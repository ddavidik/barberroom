import { existsSync } from "node:fs";
import content from "../content/barbers.json";
import { parseBarbers } from "../src/domain/barbers";

parseBarbers(content, (path) => existsSync(`public${path}`));
console.log("Barber content and referenced assets valid");
