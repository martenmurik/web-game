import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverFile = path.join(__dirname, "../server/server.js");
const serverDir = path.dirname(serverFile);

const child = spawn("node", [serverFile], {
  stdio: "inherit",
  cwd: serverDir, // ensures server .env is loaded correctly
});

child.on("close", (code) => {
  console.log(`Server exited with code ${code}`);
});

