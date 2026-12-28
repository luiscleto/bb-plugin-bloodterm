import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { preload, TerminalView } from "./src/TerminalView";

export default definePluginApp((app) => {
  app.slots.experimental_terminalRenderer({
    id: "bloodterm",
    title: "Bloodterm",
    description: "Made for touchscreens: selection handles, swipes in full-screen programs, links to tap.",
    component: TerminalView,
    preload,
  });
});
