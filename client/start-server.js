// client/start-server.js
import { spawn } from "child_process";
import path from "path";

const serverPath = path.resolve("../server/server.js");

const child = spawn("node", [serverPath], { stdio: "inherit" });

child.on("close", (code) => {
  console.log(`Server process exited with code ${code}`);
});
