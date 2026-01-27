import * as path from "path";
import * as fs from "fs";
import * as child_process from "child_process";
import * as util from "util";

const app_folder_path = path.dirname(import.meta.dirname);

// Section for configurable variables
const output_file_path = path.resolve(app_folder_path, "5hell-Documentation.md");
// End of section

console.log("Extracting documentation from 5hell...");

// Create the cache folder.
const cache_folder_path = path.resolve(app_folder_path, ".cache");
fs.mkdirSync(
  cache_folder_path,
  {
    recursive: true
  }
);

// Ensure that a local copy of the 5hell repository is on the host system, if not, clone 5hell's GitHub repository.
const gh_5hell_github_repo_url = "https://github.com/jhook777/5hell-for-Grey-Hack-the-Game.git";
const gh_5hell_github_repo_name = "5hell-for-Grey-Hack-the-Game";
const cached_5hell_folder_path = path.resolve(cache_folder_path, gh_5hell_github_repo_name);
if (fs.existsSync(cached_5hell_folder_path) == false) {
  try {
    child_process.execSync(
      `git clone ${gh_5hell_github_repo_url} ${cached_5hell_folder_path}`,
      {
        stdio: "ignore"
      }
    );
  } catch (err) {
    console.error("An error occurred while trying to clone the 5hell GitHub repository.", err);
    process.exit(-1);
  }
}

// Ensure that the local copy of the 5hell repository is up to date with upstream.
try {
  child_process.execSync(
    "git pull",
    {
      cwd: path.resolve(cached_5hell_folder_path)
    }
  );
} catch (err) {
  console.error("An error occurred while ensuring that the local copy of 5hell was up to date.", err);
  process.exit(-1);
}

const gh_5hell_src_file_path = path.resolve(cached_5hell_folder_path, "5hell.src");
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

fs.writeFileSync(gh_5hell_src_file_path, original_5hell_src_file_content);
console.log("Reversed temporary patch to 5hell's source code successfully.");

fs.writeFileSync(output_file_path, output);

console.log("Done.");
