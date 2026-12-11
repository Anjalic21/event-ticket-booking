import "dotenv/config";
import { validateConfig } from "./config/env.js";

const config = validateConfig(process.env);

const { app } = await import("./app.js");

app.listen(config.port, () => {
  console.log(
    `Server running on http://localhost:${config.port}`
  );
});
