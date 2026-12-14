import { getDexHome } from "../core/storage/paths.js";

export function dirCommand(args: string[], storagePath: string): void {
  const isGlobal = args.includes("--global") || args.includes("-g");

  if (isGlobal) {
    console.log(getDexHome());
  } else {
    console.log(storagePath);
  }
}
