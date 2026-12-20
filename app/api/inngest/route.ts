// import { serve } from "inngest/next";
// import { inngest } from "../../../inngest/client";
// import { processTask } from "./function";

// export const { GET, POST, PUT } = serve({
//   client: inngest,
//   functions: [processTask],
// });

import { serve } from "inngest/next";
import { inngest } from "../../../inngest/client";
import { ExecuteScheduledAgent, ProcessScheduledAgent } from "./function";

export const { GET, POST, PUT } = serve({
    client: inngest,
    functions: [ProcessScheduledAgent, ExecuteScheduledAgent],
});