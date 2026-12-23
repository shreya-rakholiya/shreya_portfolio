"use client";

type Palette = {
  silver: string;
  fill: string;
  laptop: string;
  screen: string;
  wood: string;
  metal: string;
  glow: string;
  seat: string;
};

/**
 * Procedural laptop prop for the perched beat.
 * Sits naturally on the character's lap (y ≈ 0.44 in avatar local units).
 * Base extends forward, lid hinge is at +Z so the outer lid and logo face the viewer,
 * while the illuminated screen faces the character.
 */
export function Laptop({ palette }: { palette: Palette }) {
  return (
    <group position={[-0.03, 0.55, 0.39]}>
      {/* Laptop base chassis (resting on lap above thighs) */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.48, 0.016, 0.30]} />
        <meshStandardMaterial
          color={palette.laptop}
          roughness={0.35}
          metalness={0.3}
        />
      </mesh>

      {/* Keyboard tray (hands type on keyboard deck behind screen) */}
      <mesh position={[0, 0.009, -0.05]}>
        <boxGeometry args={[0.44, 0.002, 0.16]} />
        <meshStandardMaterial
          color={palette.metal}
          roughness={0.6}
          metalness={0.2}
        />
      </mesh>

      {/* Trackpad */}
      <mesh position={[0, 0.009, 0.07]}>
        <boxGeometry args={[0.14, 0.002, 0.065]} />
        <meshStandardMaterial
          color={palette.silver}
          roughness={0.4}
          metalness={0.3}
        />
      </mesh>

      {/* Laptop lid (hinged in front of all typing hands and fingers) */}
      <group position={[0, 0.01, 0.16]} rotation={[0.18, 0, 0]}>
        {/* Lid casing */}
        <mesh position={[0, 0.145, 0]}>
          <boxGeometry args={[0.48, 0.29, 0.012]} />
          <meshStandardMaterial
            color={palette.laptop}
            roughness={0.35}
            metalness={0.3}
          />
        </mesh>

        {/* Outer lid logo circle (facing +Z toward camera/viewer) */}
        <mesh position={[0, 0.145, 0.0065]}>
          <circleGeometry args={[0.024, 24]} />
          <meshStandardMaterial
            color={palette.silver}
            roughness={0.2}
            metalness={0.7}
          />
        </mesh>

        {/* Illuminated screen (facing -Z toward character's eyes) */}
        <mesh position={[0, 0.145, -0.0065]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.45, 0.25]} />
          <meshStandardMaterial
            color={palette.screen}
            emissive={palette.screen}
            emissiveIntensity={0.6}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Floating executive desk setup for the final coding beat.
 * Proportioned to match VRM avatar sitting dimensions (hips at y ≈ 0.44, hands typing on keyboard at y ≈ 0.54).
 */
export function Desk({ palette }: { palette: Palette }) {
  const leg = (x: number, z: number) => (
    <mesh position={[x, 0.29, z]}>
      <boxGeometry args={[0.03, 0.58, 0.03]} />
      <meshStandardMaterial
        color={palette.metal}
        roughness={0.35}
        metalness={0.7}
      />
    </mesh>
  );

  return (
    <group>
      {/* ── Ergonomic Chair ── */}
      {/* Cushion (supporting hips directly at sitting height y ≈ 0.44) */}
      <mesh position={[0, 0.43, 0.01]}>
        <boxGeometry args={[0.46, 0.05, 0.42]} />
        <meshStandardMaterial color={palette.seat} roughness={0.6} />
      </mesh>
      {/* Lumbar support / Backrest (supporting back up to shoulders) */}
      <mesh position={[0, 0.71, -0.18]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.42, 0.48, 0.06]} />
        <meshStandardMaterial color={palette.seat} roughness={0.6} />
      </mesh>
      {/* Chair center stem */}
      <mesh position={[0, 0.22, 0.01]}>
        <cylinderGeometry args={[0.025, 0.025, 0.40]} />
        <meshStandardMaterial color={palette.metal} metalness={0.7} />
      </mesh>
      {/* Star base */}
      <mesh position={[0, 0.02, 0.01]}>
        <cylinderGeometry args={[0.26, 0.26, 0.02, 5]} />
        <meshStandardMaterial color={palette.metal} metalness={0.7} />
      </mesh>

      {/* ── Desk Surface ── */}
      {/* Table top (elevated so thighs fit cleanly underneath, wrists rest naturally) */}
      <mesh position={[0.10, 0.595, 0.51]}>
        <boxGeometry args={[1.38, 0.03, 0.64]} />
        <meshStandardMaterial
          color={palette.wood}
          roughness={0.65}
          metalness={0.1}
        />
      </mesh>
      {/* Desk legs */}
      {leg(-0.50, 0.23)}
      {leg(0.70, 0.23)}
      {leg(-0.50, 0.79)}
      {leg(0.70, 0.79)}

      {/* ── Desk Pad / Mouse Mat ── */}
      <mesh position={[0.08, 0.612, 0.44]}>
        <boxGeometry args={[0.76, 0.004, 0.36]} />
        <meshStandardMaterial color="#1a1c22" roughness={0.8} />
      </mesh>

      {/* ── Mechanical Keyboard (positioned directly under typing fingers) ── */}
      <group position={[-0.01, 0.622, 0.38]}>
        {/* Keyboard Chassis */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.44, 0.02, 0.18]} />
          <meshStandardMaterial color={palette.metal} roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Keycaps Area (raised keycap surface touched by fingers) */}
        <mesh position={[0, 0.012, 0]}>
          <boxGeometry args={[0.41, 0.012, 0.15]} />
          <meshStandardMaterial color="#2d3039" roughness={0.6} />
        </mesh>
      </group>

      {/* ── Mouse ── */}
      <mesh position={[0.32, 0.624, 0.38]}>
        <boxGeometry args={[0.07, 0.022, 0.11]} />
        <meshStandardMaterial color={palette.metal} roughness={0.4} />
      </mesh>

      {/* ── Ultrawide Monitor (behind keyboard at back of desk) ── */}
      <group position={[0.02, 0.610, 0.70]} rotation={[0, -0.15, 0]}>
        {/* Monitor Base */}
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.20, 0.015, 0.14]} />
          <meshStandardMaterial color={palette.metal} metalness={0.5} />
        </mesh>
        {/* Monitor Pole */}
        <mesh position={[0, 0.15, 0.02]}>
          <boxGeometry args={[0.03, 0.28, 0.025]} />
          <meshStandardMaterial color={palette.metal} metalness={0.5} />
        </mesh>
        {/* Monitor Frame */}
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.72, 0.38, 0.025]} />
          <meshStandardMaterial
            color={palette.metal}
            roughness={0.3}
            metalness={0.5}
          />
        </mesh>
        {/* Monitor Display Screen */}
        <mesh position={[0, 0.36, -0.014]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.68, 0.34]} />
          <meshStandardMaterial
            color={palette.glow}
            emissive={palette.glow}
            emissiveIntensity={1.3}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* ── PC Tower / Server (at back right of desk) ── */}
      <mesh position={[0.56, 0.800, 0.58]}>
        <boxGeometry args={[0.20, 0.38, 0.34]} />
        <meshStandardMaterial
          color={palette.metal}
          roughness={0.35}
          metalness={0.5}
        />
      </mesh>
      {/* Internal Neon glow strip */}
      <mesh
        position={[0.455, 0.800, 0.58]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[0.30, 0.32]} />
        <meshStandardMaterial
          color={palette.glow}
          emissive={palette.glow}
          emissiveIntensity={0.8}
          transparent
          opacity={0.75}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export type { Palette };
