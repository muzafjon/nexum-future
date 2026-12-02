import { createServerFn } from "@tanstack/react-start";

/** Server-controlled app mode. Demo mode is on unless NEXUM_DEMO_MODE=false is set on the server. */
export const getAppConfig = createServerFn({ method: "GET" }).handler(async () => {
  const demoMode = process.env["NEXUM_DEMO_MODE"] !== "false";
  return { demoMode, dataSource: demoMode ? "synthetic" : "integration-pending", version: "3.0.0" };
});
