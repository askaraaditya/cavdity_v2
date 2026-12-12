import { Icon, type IconProps } from "@/components/icons/Icon";
import type { GlyphName } from "@/components/icons/registry";

/**
 * Ready-made icon components with the names an engineer looks for. Each one is
 * the built-in line icon of that meaning, so it follows the active template and
 * both colour modes like every other icon, and takes the same `size`, `label`
 * and `className` props.
 *
 *   <CircuitIcon size="nav" />
 */

export type NamedIconProps = Omit<IconProps, "name">;

function named(glyph: GlyphName, displayName: string) {
  function NamedIcon(props: NamedIconProps) {
    return <Icon name={glyph} {...props} />;
  }
  NamedIcon.displayName = displayName;
  return NamedIcon;
}

export const EngineeringIcon = named("gear", "EngineeringIcon");
export const CircuitIcon = named("circuit-board", "CircuitIcon");
export const SensorIcon = named("sensor", "SensorIcon");
export const ArduinoIcon = named("arduino-board", "ArduinoIcon");
export const PLControllerIcon = named("plc", "PLControllerIcon");
export const RoboticsIcon = named("robotics", "RoboticsIcon");
export const MeasurementIcon = named("measurement", "MeasurementIcon");
export const CodeIcon = named("code-editor", "CodeIcon");
export const DatabaseIcon = named("database", "DatabaseIcon");
export const DesignIcon = named("graphic-design", "DesignIcon");
export const DocumentIcon = named("documents", "DocumentIcon");
export const LearningIcon = named("learning", "LearningIcon");
export const UploadIcon = named("upload", "UploadIcon");
export const AdminIcon = named("admin", "AdminIcon");

/** The list the admin library page shows: component name and the built-in icon behind it. */
export const NAMED_ICONS = [
  { name: "EngineeringIcon", glyph: "gear", Component: EngineeringIcon },
  { name: "CircuitIcon", glyph: "circuit-board", Component: CircuitIcon },
  { name: "SensorIcon", glyph: "sensor", Component: SensorIcon },
  { name: "ArduinoIcon", glyph: "arduino-board", Component: ArduinoIcon },
  { name: "PLControllerIcon", glyph: "plc", Component: PLControllerIcon },
  { name: "RoboticsIcon", glyph: "robotics", Component: RoboticsIcon },
  { name: "MeasurementIcon", glyph: "measurement", Component: MeasurementIcon },
  { name: "CodeIcon", glyph: "code-editor", Component: CodeIcon },
  { name: "DatabaseIcon", glyph: "database", Component: DatabaseIcon },
  { name: "DesignIcon", glyph: "graphic-design", Component: DesignIcon },
  { name: "DocumentIcon", glyph: "documents", Component: DocumentIcon },
  { name: "LearningIcon", glyph: "learning", Component: LearningIcon },
  { name: "UploadIcon", glyph: "upload", Component: UploadIcon },
  { name: "AdminIcon", glyph: "admin", Component: AdminIcon },
] as const satisfies ReadonlyArray<{ name: string; glyph: GlyphName; Component: (props: NamedIconProps) => React.JSX.Element }>;
