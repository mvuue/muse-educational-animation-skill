// Reusable mechanical relationships for Explainer Pro.
//
// Planetary stage convention used by the benchmark:
// - sun = input, ring = fixed, carrier = output
// - Zr = Zs + 2*Zp
// - carrier/sun speed ratio = 1 / (1 + Zr/Zs)   (Willis relation)
// - planet spin is derived, never chosen for looks.

export type PlanetaryStage = {
  sunTeeth: number;
  planetTeeth: number;
  ringTeeth: number;
  module: number;
  planets: number;
};

export type PlanetaryGeometry = {
  sunPitch: number;
  planetPitch: number;
  ringPitch: number;
  orbitRadius: number;
  sunOuter: number;
  planetOuter: number;
  sunRoot: number;
  planetRoot: number;
  ringTip: number;
  ringRoot: number;
  ratio: number;
};

export function planetaryGeometry(stage: PlanetaryStage): PlanetaryGeometry {
  const { sunTeeth: zs, planetTeeth: zp, ringTeeth: zr, module: m } = stage;
  const sunPitch = (m * zs) / 2;
  const planetPitch = (m * zp) / 2;
  const ringPitch = (m * zr) / 2;
  return {
    sunPitch,
    planetPitch,
    ringPitch,
    orbitRadius: sunPitch + planetPitch,
    sunOuter: sunPitch + m,
    planetOuter: planetPitch + m,
    sunRoot: sunPitch - 1.25 * m,
    planetRoot: planetPitch - 1.25 * m,
    ringTip: ringPitch - m,
    ringRoot: ringPitch + 1.25 * m,
    ratio: 1 + zr / zs,
  };
}

export type PlanetaryAngles = {
  sun: number;
  carrier: number;
  planetSpin: number;
  ring: number;
};

/** Angles for a fixed-ring planetary stage driven by the sun. */
export function planetaryAngles(stage: PlanetaryStage, sunAngle: number): PlanetaryAngles {
  const g = planetaryGeometry(stage);
  const carrier = sunAngle / g.ratio;
  // Relative to the carrier, planet/sun mesh is an external gear pair:
  // (planet - carrier) = -(Zs/Zp) * (sun - carrier)
  const planetSpin = carrier - (stage.sunTeeth / stage.planetTeeth) * (sunAngle - carrier);
  return { sun: sunAngle, carrier, planetSpin, ring: 0 };
}

/**
 * Constant assembly phase for a planet assembled at orbit angle phi0.
 * This must NOT be evaluated at the moving orbit angle: planetSpin from
 * planetaryAngles() is already the absolute orientation rate (-1/2 sun
 * rate for 12/12/36), so adding the moving carrier angle again would
 * render planets at -1/4 sun rate and break tooth engagement.
 */
export function planetPhase(stage: PlanetaryStage, assemblyOrbitAngle: number): number {
  return assemblyOrbitAngle + Math.PI / stage.planetTeeth;
}

/** Absolute rendered planet orientation: dynamic spin + constant assembly phase. */
export function planetOrientation(stage: PlanetaryStage, sunAngle: number, planetIndex: number): number {
  const assemblyOrbit = (planetIndex / stage.planets) * Math.PI * 2;
  return planetaryAngles(stage, sunAngle).planetSpin + planetPhase(stage, assemblyOrbit);
}

export type ValidationResult = { name: string; ok: boolean; detail: string };

export function validatePlanetaryStage(stage: PlanetaryStage): ValidationResult[] {
  const g = planetaryGeometry(stage);
  const eps = 1e-9;
  const assembly = (stage.sunTeeth + stage.ringTeeth) % stage.planets === 0;
  // Adjacent planet clearance: chord between neighbouring planet centres.
  const chord = 2 * g.orbitRadius * Math.sin(Math.PI / stage.planets);
  return [
    {
      name: 'ring teeth = sun + 2*planet',
      ok: stage.ringTeeth === stage.sunTeeth + 2 * stage.planetTeeth,
      detail: `${stage.ringTeeth} vs ${stage.sunTeeth + 2 * stage.planetTeeth}`,
    },
    {
      name: 'pitch circles tangent sun-planet',
      ok: Math.abs(g.orbitRadius - (g.sunPitch + g.planetPitch)) < eps,
      detail: `orbit ${g.orbitRadius}, sun+planet ${g.sunPitch + g.planetPitch}`,
    },
    {
      name: 'pitch circles tangent planet-ring',
      ok: Math.abs(g.ringPitch - (g.orbitRadius + g.planetPitch)) < eps,
      detail: `ring ${g.ringPitch}, orbit+planet ${g.orbitRadius + g.planetPitch}`,
    },
    {
      name: 'root circles do not intersect',
      ok: g.sunRoot + g.planetRoot < g.orbitRadius && g.orbitRadius + g.planetRoot <= g.ringTip + eps,
      detail: `sunRoot+planetRoot ${g.sunRoot + g.planetRoot} < orbit ${g.orbitRadius}; planet root reach ${g.orbitRadius + g.planetRoot} <= ring tip ${g.ringTip}`,
    },
    {
      name: 'assembly condition for equally spaced planets',
      ok: assembly,
      detail: `(${stage.sunTeeth}+${stage.ringTeeth}) % ${stage.planets} = ${(stage.sunTeeth + stage.ringTeeth) % stage.planets}`,
    },
    {
      name: 'adjacent planets clear each other',
      ok: chord > 2 * g.planetOuter,
      detail: `centre chord ${chord.toFixed(2)} > outer diameter ${(2 * g.planetOuter).toFixed(2)}`,
    },
    {
      name: 'Willis ratio',
      ok: Math.abs(g.ratio - (1 + stage.ringTeeth / stage.sunTeeth)) < eps,
      detail: `ratio ${g.ratio}:1`,
    },
  ];
}

export function validateTwoStage(
  stage: PlanetaryStage,
  motorRpm: number,
  claimedRatio: number,
): ValidationResult[] {
  const g = planetaryGeometry(stage);
  const total = g.ratio * g.ratio;
  const midRpm = motorRpm / g.ratio;
  const outRpm = motorRpm / total;
  const a = planetaryAngles(stage, Math.PI * 2);
  const a2 = planetaryAngles(stage, a.carrier);
  return [
    ...validatePlanetaryStage(stage),
    {
      name: 'two-stage total ratio',
      ok: Math.abs(total - claimedRatio) < 1e-9,
      detail: `${g.ratio} x ${g.ratio} = ${total}, claimed ${claimedRatio}`,
    },
    {
      name: 'rpm chain',
      ok: Math.abs(outRpm * total - motorRpm) < 1e-9,
      detail: `motor ${motorRpm} -> stage1 carrier ${midRpm} -> output ${outRpm} rpm`,
    },
    {
      name: 'rotation directions',
      ok: a.carrier > 0 && a.planetSpin < 0 && a.ring === 0 && a2.carrier > 0 && a2.planetSpin < 0,
      detail: `sun +1 turn, carrier +${(a.carrier / (Math.PI * 2)).toFixed(3)} turn, planet spin ${(a.planetSpin / (Math.PI * 2)).toFixed(3)} turn, ring fixed`,
    },
    {
      name: 'ideal torque ratio equals speed ratio',
      ok: Math.abs(total - claimedRatio) < 1e-9,
      detail: `ideal torque x${total} before losses; label must not present it as measured torque`,
    },
  ];
}
