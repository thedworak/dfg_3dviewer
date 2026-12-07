// Which tools the viewer offers (viewer.tools in viewer-settings.json, the
// Drupal module's settings, and ?tools= in the page's address):
//
//   "all"                          every tool (the default)
//   "all -liveLink -sounds"        every tool but these
//   "ruler annotate clippingPlanes" only these (also as a JSON array)
//   "all -file", "look ruler"      a menu by its name (look, analysis,
//                                  model, story, file, settings, navigation,
//                                  device) or a group of the classic
//                                  toolbar (transform, display, view,
//                                  appearance, inspect, help) for its tools
//
// Words are read left to right: a name (or "+name") adds, "-name" (or
// "!name") takes away; a list starting with a removal starts from "all".
// Commas count as spaces. The address can only take more away: ?tools= is
// applied to what the settings allow, never past it (an embed cannot bring
// back a tool the site left out). Unknown names are reported once in the
// console and the event log.
//
// The tools are the toolbar's (editor-toolbar.js, by their key); a tool
// left out is not built, in either layout, and nothing else offers it.

import { core } from "../core.js";
import { MENU_TOOL_GROUPS } from "./menu-toolbar.js";

// Never left out: what holds the toolbar together.
const STRUCTURAL = new Set(["moveToolbar", "expand"]);

const warned = new Set();

// The words of a setting: a string or an array of strings.
export function toolWords(spec) {
  const list = Array.isArray(spec) ? spec : spec == null ? [] : [spec];
  return list.flatMap((item) => String(item ?? "").split(/[\s,]+/)).map((word) => word.trim()).filter(Boolean);
}

// The keys a word names: a tool, a menu, a classic group, or "all".
function expand(name, tools) {
  if (name === "all") return tools.map((tool) => tool.key);
  if (MENU_TOOL_GROUPS[name]) return MENU_TOOL_GROUPS[name];
  const inGroup = tools.filter((tool) => tool.group === name).map((tool) => tool.key);
  if (inGroup.length) return inGroup;
  return tools.some((tool) => tool.key === name) ? [name] : null;
}

// The set of keys `spec` allows of `tools` ([{ key, group }]), and the names
// it did not know. No spec (or an empty one): every tool.
export function resolveTools(spec, tools) {
  const words = toolWords(spec);
  const all = tools.map((tool) => tool.key);
  if (!words.length) return { allowed: new Set(all), unknown: [] };
  const unknown = [];
  const allowed = new Set(/^[-!]/.test(words[0]) ? all : []);
  for (const word of words) {
    const remove = word[0] === "-" || word[0] === "!";
    const name = word.replace(/^[-!+]/, "");
    const keys = expand(name, tools);
    if (!keys) {
      unknown.push(name);
      continue;
    }
    keys.forEach((key) => (remove ? allowed.delete(key) : allowed.add(key)));
  }
  return { allowed, unknown };
}

// The settings' tools, narrowed by ?tools=.
export function toolsSetting() {
  return {
    settings: core.CONFIG?.viewer?.tools,
    address: new URLSearchParams(window.location.search).get("tools"),
  };
}

// `tools` ([{ key, group }]) without the ones the settings and the address
// leave out. Structural tools always stay.
export function filterTools(tools, { settings, address } = toolsSetting()) {
  const fromSettings = resolveTools(settings, tools);
  const fromAddress = resolveTools(address, tools);
  [...fromSettings.unknown, ...fromAddress.unknown].forEach((name) => {
    if (warned.has(name)) return;
    warned.add(name);
    console.warn(`viewer.tools: "${name}" is no tool, menu or group of this viewer`);
  });
  return tools.filter((tool) => STRUCTURAL.has(tool.key) || (fromSettings.allowed.has(tool.key) && fromAddress.allowed.has(tool.key)));
}
