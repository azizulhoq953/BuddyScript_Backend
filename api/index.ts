//this file manily created for vercel deployment purposes, as vercel needs an entry point to start the server, and it should be in the root directory of the project. so we created this file and export the app from src/app.ts, and then we can import this file in src/server.ts and start the server.
import app from "../src/app";

export default app;
