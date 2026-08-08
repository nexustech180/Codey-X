// Vercel's filesystem-routed serverless entry point. Express apps are
// directly compatible with Vercel's Node (req, res) handler signature, so
// no adapter is needed — just export the configured app.
//
// Deliberately does not import "../src/load-env.js": there's no repo-root
// .env file in the deployed bundle, and Vercel injects env vars directly
// into process.env already.
import { app } from "../src/app.js";

export default app;
