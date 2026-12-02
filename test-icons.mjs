
import * as icons from "lucide-react";

console.log(
  Object.keys(icons).filter((name) =>
    /instagram|facebook|twitter|youtube|atSign/i.test(name)
  )
);
