import { dirname, join } from "node:path";
import { $ } from "bun";

const VERSION_PATH = join(
   dirname(new URL(import.meta.url).pathname),
   "./dist/VERSION",
);

await $`git rev-parse HEAD:backend > ${VERSION_PATH}`;
