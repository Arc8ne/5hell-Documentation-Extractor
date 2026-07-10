import * as path from "path";
import * as fs from "fs";
import * as child_process from "child_process";
import * as util from "util";
import { program } from "commander";

const app_folder_path = path.dirname(import.meta.dirname);
program.option(
  "--output-file-path <file_path>",
  "The path to output the generated documentation file to",
  path.resolve(app_folder_path, "5hell-Documentation.md")
).description("A tool to generate complete documentation for the 5hell tool for the game Grey Hack.").parse();
// `path.resolve` is called here in case a relative path is specified so that it can be resolved to an absolute one.
const output_file_path = path.resolve(
  program.opts().outputFilePath
);

console.log("Extracting documentation from 5hell...");

// Ensure that the local copy of the 5hell repository is up to date with upstream.
try {
  child_process.execSync("git submodule update --init --remote");
} catch (err) {
  console.error("An error occurred while ensuring that the local copy of 5hell was up to date.", err);
  process.exit(-1);
}

const gh_5hell_folder_path = path.resolve(app_folder_path, "5hell-for-Grey-Hack-the-Game");
const gh_5hell_src_file_path = path.resolve(gh_5hell_folder_path, "5hell.src");
const original_5hell_src_file_content = fs.readFileSync(gh_5hell_src_file_path, "utf8");
const patched_5hell_src_code = original_5hell_src_file_content.replace("while true", "while false")
console.log("Applying temporary patch to 5hell's source code. If you need to terminate the program for whatever reason, it is recommended that you do not do so until the patch has been successfully reversed.");
fs.writeFileSync(gh_5hell_src_file_path, patched_5hell_src_code);

const help_extractor_src_file_path = path.resolve(app_folder_path, "src", "help-extractor.src");
let output = "";
try {
  output = util.stripVTControlCharacters(
    child_process.execSync(
      `greybel execute ${help_extractor_src_file_path}`
    // Remove excess newlines and the execution time outputted by the `greybel execute` command from the output.
    ).toString().replace(/[ \n]*Execution time: [0-9]+ms/, "")
  );
} catch (err) {
  console.error("An error occurred while trying to start the help extractor process.", err);
  process.exit(-1);
}

// We use Git to reverse the temporary change made to the affected file in the local copy of the 5hell repository as that method is more robust compared to writing the cached original content of the affected file back to it. In case the program unexpectedly crashes or is terminated before the temporary patch can be reversed, the 1st method ensures that the affected file is eventually restored back to its original state while the 2nd method does not do so.
try {
  child_process.execSync(
    "git restore .",
    {
      cwd: gh_5hell_folder_path
    }
  );
} catch (err) {
  console.error("An error occurred while trying to reverse the temporary patch to 5hell's source code.", err);
  process.exit(-1);
}
console.log("Reversed temporary patch to 5hell's source code successfully.");

fs.writeFileSync(output_file_path, output);

console.log("Done.");
