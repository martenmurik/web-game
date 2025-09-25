import { exec } from "child_process";
import path from "path";

const serverPath = path.resolve("../server");

exec(`npm install`, { cwd: serverPath }, (err, stdout, stderr) => {
  if (err) {
    console.error(`Error installing server dependencies: ${err}`);
    process.exit(1);
  }
  console.log(stdout);
  console.error(stderr);
});
