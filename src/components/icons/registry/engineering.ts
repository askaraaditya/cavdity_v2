import { circle, dot, gear, rect } from "./geometry";
import { def } from "./types";

/**
 * Engineering and industrial: tools, machines, electronics, automation and
 * instruments. Drawn as technical line art: straight runs, round or square
 * joins depending on the template, nothing decorative.
 */
export const ENGINEERING_GLYPHS = {
  tools: def(["M18.4 3.8a4.1 4.1 0 0 0-5 5.2L4.9 17.5a2 2 0 0 0 2.8 2.8l8.5-8.5a4.1 4.1 0 0 0 5.2-5l-2.5 2.5-2.2-.6-.6-2.2z"]),
  mechanical: def([gear(9, 14.5, 7, 5.3, 8), circle(9, 14.5, 2), gear(18, 6, 4, 3, 6)], [0]),
  gear: def([gear(12, 12, 9.5, 7.4, 8), circle(12, 12, 3.2)], [0]),
  electrical: def(["M13.5 2.5L5 13.5h6.2l-1.2 8 8.5-11h-6.2z"], [0]),
  electronics: def(["M2 12h3.5l1.7-5 3.2 10 3.2-10 3.2 10 1.7-5H22"]),
  "circuit-board": def([rect(3, 3, 18, 18, 2.5), "M7.5 8.5H12v4", "M12 12.5h4.5", "M7.5 16h5.5", circle(7.5, 8.5, 1), circle(16.5, 12.5, 1), circle(7.5, 16, 1)], [0]),
  components: def(["M2 12h8", "M10 5.5v13", "M14 5.5v13", "M14 12h8"]),
  sensor: def([rect(3, 9, 9, 6, 1.5), "M12 12h2", "M16.5 8.5a5 5 0 0 1 0 7", "M19.5 6a9 9 0 0 1 0 12"], [0]),
  actuator: def([rect(3, 8.5, 10, 7, 1.5), "M13 12h6", rect(19, 9.5, 2.5, 5, 0.6), "M6 8.5V6", "M10 8.5V6"], [0]),
  microcontroller: def([rect(7, 7, 10, 10, 1.5), "M10 7V3.5", "M14 7V3.5", "M10 17v3.5", "M14 17v3.5", "M7 10H3.5", "M7 14H3.5", "M17 10h3.5", "M17 14h3.5", dot(9.8, 9.8)], [0]),
  "arduino-board": def([rect(2.5, 6.5, 19, 11, 2), circle(9.5, 12, 2.6), circle(14.5, 12, 2.6), "M7 6.5v-2", "M10 6.5v-2", "M14 6.5v-2", "M17 6.5v-2", "M7 17.5v2", "M10 17.5v2", "M14 17.5v2", "M17 17.5v2"], [0]),
  plc: def([rect(3, 3.5, 18, 17, 2), "M3 9h18", circle(7, 6.2, 0.7), circle(10, 6.2, 0.7), "M14 6.2h4", "M6.5 13h4", "M13.5 13h4", "M6.5 17h4", "M13.5 17h4"], [0]),
  automation: def(["M20 12a8 8 0 0 0-13.7-5.6", "M6.3 3v3.4h3.4", "M4 12a8 8 0 0 0 13.7 5.6", "M17.7 21v-3.4h-3.4", circle(12, 12, 2.6)]),
  robotics: def([rect(5, 8.5, 14, 10.5, 3), "M12 8.5V5", circle(12, 3.7, 1.2), circle(9, 13.2, 1.1), circle(15, 13.2, 1.1), "M9.5 16.5h5", "M5 13.5H3", "M19 13.5h2"], [0]),
  "robot-arm": def([rect(3, 19, 9, 2.5, 0.6), "M7.5 19v-5", circle(7.5, 12.6, 1.8), "M8.8 11.3L13.4 6.7", circle(14.8, 5.3, 1.8), "M16.4 4.2l3.6-1.4", "M16.4 6.6l3.6 1.4"], [2]),
  motor: def([circle(12, 12, 7.5), "M9 15.5V8.5l3 4 3-4v7", "M19.5 12H22", "M2 12h2.5"], [0]),
  measurement: def([rect(2.5, 8, 19, 8, 1.2), "M6.5 8v3", "M10 8v2", "M13.5 8v3", "M17 8v2"], [0]),
  "temperature-sensor": def(["M10 14.2V5a2 2 0 0 1 4 0v9.2a4 4 0 1 1-4 0z", "M12 9v7.5", "M17 6h3", "M17 9.5h2"], [0]),
  "pressure-transmitter": def([circle(12, 9.5, 6.5), "M12 9.5l3-3", dot(12, 9.5), "M12 16v4", "M8.5 20.5h7", "M9 16h6"], [0]),
  "flow-meter": def(["M2 12h4.5", "M17.5 12H22", circle(12, 12, 5.5), "M9.5 12h5", "M13 9.8l2.2 2.2-2.2 2.2", "M12 6.5V3.5", "M9.5 3.5h5"], [2]),
  "level-transmitter": def(["M6 7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z", "M6 13c2-1.6 4 1.6 6 0s4-1.6 6 0", "M12 5V2.5", "M21.5 8.5h-2", "M21.5 12.5h-1.5", "M21.5 16.5h-2"], [0]),
  oscilloscope: def([rect(2.5, 4, 19, 16, 2), rect(5.5, 7, 9.5, 10, 1), "M7 12c.9-3 2-3 3 0s2.1 3 3 0", circle(18.3, 9.2, 1.1), circle(18.3, 14.6, 1.1)], [0]),
  multimeter: def([rect(5.5, 2.5, 13, 19, 2.2), rect(8.5, 5.5, 7, 4, 0.8), circle(12, 15, 3), "M12 15l1.6-1.6"], [0]),
  "technical-drawing": def([rect(3, 4, 18, 16, 1.5), "M6.5 16h11", "M6.5 14v4", "M17.5 14v4", circle(9.5, 9.5, 2), rect(13.5, 7.5, 4, 4)], [0]),
  cad: def(["M4.5 20V4l15 16z", "M8.5 16v-5l4.5 5z"], [0]),
  "cube-3d": def(["M12 2.8l8 4.5v9.4l-8 4.5-8-4.5V7.3z", "M12 12l8-4.7", "M12 12L4 7.3", "M12 12v9.2"], [0]),
  "industrial-control": def([rect(3, 4, 18, 16, 2), circle(8, 9, 1.7), circle(13, 9, 1.7), "M6.5 15h11", "M9.5 13v4", "M15 13.2v3.6"], [0]),
} as const;
