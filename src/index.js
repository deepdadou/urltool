#!/usr/bin/env node

"use strict";

// ── Colors (zero deps) ──────────────────────────────────────────────
const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  bgBlue: "\x1b[44m",
  bgMagenta: "\x1b[45m",
};
const color = (code, str) => `${code}${str}${c.reset}`;
const bold = (s) => color(c.bold, s);
const field = (k, v) => `  ${color(c.cyan, k.padEnd(14))} ${color(c.white, v)}`;

// ── Banner ──────────────────────────────────────────────────────────
function banner() {
  console.log(
    `\n${color(c.bgMagenta, bold(" urltool "))} ${color(c.magenta, "v1.0.0")}\n`
  );
}

// ── Help ────────────────────────────────────────────────────────────
function help() {
  banner();
  console.log(`${bold("Usage:")}`);
  console.log(`  urltool <command> [args]\n`);
  console.log(`${bold("Commands:")}`);
  console.log(field("parse", "<url>          Break down URL components"));
  console.log(field("encode", "<text>         URL-encode text"));
  console.log(field("decode", "<text>         URL-decode text"));
  console.log(field("base64 encode", "<text>  Base64-encode text"));
  console.log(field("base64 decode", "<text>  Base64-decode text"));
  console.log(field("shorten", "<url>         Show URL metadata / shorten info"));
  console.log(field("status", "<url>          Fetch HTTP status & response time"));
  console.log(field("extract", "<text>        Extract all URLs from text"));
  console.log(field("headers", "<url>         Show response headers"));
  console.log();
}

// ── Commands ────────────────────────────────────────────────────────

function cmdParse(urlStr) {
  if (!urlStr) return console.log(color(c.red, "✗  URL required")));
  try {
    const u = new URL(urlStr);
    banner();
    console.log(bold("Parsed URL Components:\n"));
    console.log(field("Protocol", u.protocol));
    console.log(field("Hostname", u.hostname));
    console.log(field("Port", u.port || "(default)"));
    console.log(field("Pathname", u.pathname));
    console.log(field("Search", u.search || "(none)"));
    console.log(field("Hash", u.hash || "(none)"));
    console.log(field("Origin", u.origin));
    console.log(field("Href", u.href));
    if (u.searchParams.toString()) {
      console.log(`\n${bold("Query Parameters:")}`);
      for (const [k, v] of u.searchParams) {
        console.log(field(k, v));
      }
    }
    console.log();
  } catch (e) {
    console.log(color(c.red, `✗  Invalid URL: ${e.message}`));
  }
}

function cmdEncode(text) {
  if (!text) return console.log(color(c.red, "✗  Text required")));
  banner();
  console.log(bold("URL Encoded:\n"));
  console.log(field("Input", text));
  console.log(field("Encoded", encodeURIComponent(text)));
  console.log(field("Encoded (URI)", encodeURI(text)));
  console.log();
}

function cmdDecode(text) {
  if (!text) return console.log(color(c.red, "✗  Text required")));
  banner();
  console.log(bold("URL Decoded:\n"));
  try {
    console.log(field("Input", text));
    console.log(field("Decoded", decodeURIComponent(text)));
  } catch (e) {
    console.log(color(c.red, `✗  Decode error: ${e.message}`));
  }
  console.log();
}

function cmdBase64(sub, text) {
  if (!text) return console.log(color(c.red, "✗  Text required")));
  banner();
  if (sub === "encode") {
    console.log(bold("Base64 Encoded:\n"));
    console.log(field("Input", text));
    console.log(field("Encoded", Buffer.from(text, "utf-8").toString("base64")));
  } else if (sub === "decode") {
    console.log(bold("Base64 Decoded:\n"));
    try {
      console.log(field("Input", text));
      console.log(field("Decoded", Buffer.from(text, "base64").toString("utf-8")));
    } catch (e) {
      console.log(color(c.red, `✗  Decode error: ${e.message}`));
    }
  } else {
    console.log(color(c.red, `✗  Unknown base64 sub-command: ${sub}`));
  }
  console.log();
}

function cmdShorten(urlStr) {
  if (!urlStr) return console.log(color(c.red, "✗  URL required")));
  try {
    const u = new URL(urlStr);
    banner();
    console.log(bold("URL Metadata:\n"));
    console.log(field("Original", u.href));
    console.log(field("Length", `${u.href.length} chars`));
    console.log(field("Domain", u.hostname));
    console.log(field("Path", u.pathname));
    console.log(field("Protocol", u.protocol));
    console.log(field("Has Query", u.search ? "Yes" : "No"));
    console.log(field("Has Hash", u.hash ? "Yes" : "No"));
    console.log(`\n${color(c.yellow, "ℹ  No external shortening service used. Showing metadata instead.")}`);
    console.log();
  } catch (e) {
    console.log(color(c.red, `✗  Invalid URL: ${e.message}`));
  }
}

function cmdStatus(urlStr) {
  if (!urlStr) return console.log(color(c.red, "✗  URL required")));
  banner();
  console.log(bold(`Fetching status: ${urlStr}\n`));

  const start = Date.now();
  const u = new URL(urlStr);
  const mod = u.protocol === "https:" ? require("https") : require("http");

  const req = mod.get(u.href, { method: "HEAD", timeout: 10000 }, (res) => {
    const ms = Date.now() - start;
    const statusColor = res.statusCode < 300 ? c.green : res.statusCode < 400 ? c.yellow : c.red;
    console.log(field("Status", `${color(statusColor, res.statusCode + " " + res.statusMessage)}`));
    console.log(field("Content-Type", res.headers["content-type"] || "(unknown)"));
    console.log(field("Response Time", `${ms}ms`));
    console.log(field("Server", res.headers["server"] || "(unknown)"));
    console.log();
  });

  req.on("error", (e) => {
    console.log(color(c.red, `✗  Request failed: ${e.message}`));
  });
  req.on("timeout", () => {
    req.destroy();
    console.log(color(c.red, "✗  Request timed out"));
  });
}

function cmdExtract(text) {
  if (!text) return console.log(color(c.red, "✗  Text required")));
  const urlRegex = /https?:\/\/[^\s<>"')\]]+/g;
  const matches = text.match(urlRegex) || [];
  banner();
  console.log(bold("Extracted URLs:\n"));
  if (matches.length === 0) {
    console.log(color(c.yellow, "  No URLs found."));
  } else {
    matches.forEach((m, i) => {
      console.log(`  ${color(c.green, (i + 1).toString().padStart(3))}  ${m}`);
    });
  }
  console.log(`\n  ${color(c.dim, `Found ${matches.length} URL(s)`)}`);
  console.log();
}

function cmdHeaders(urlStr) {
  if (!urlStr) return console.log(color(c.red, "✗  URL required")));
  banner();
  console.log(bold(`Fetching headers: ${urlStr}\n`));

  const u = new URL(urlStr);
  const mod = u.protocol === "https:" ? require("https") : require("http");

  const req = mod.get(u.href, { method: "HEAD", timeout: 10000 }, (res) => {
    for (const [k, v] of Object.entries(res.headers)) {
      const arr = Array.isArray(v) ? v : [v];
      for (const val of arr) {
        console.log(field(k, val));
      }
    }
    console.log();
  });

  req.on("error", (e) => {
    console.log(color(c.red, `✗  Request failed: ${e.message}`));
  });
  req.on("timeout", () => {
    req.destroy();
    console.log(color(c.red, "✗  Request timed out"));
  });
}

// ── Router ──────────────────────────────────────────────────────────
const [, , command, ...args] = process.argv;

switch (command) {
  case "parse":
    cmdParse(args[0]);
    break;
  case "encode":
    cmdEncode(args[0]);
    break;
  case "decode":
    cmdDecode(args[0]);
    break;
  case "base64":
    cmdBase64(args[0], args.slice(1).join(" "));
    break;
  case "shorten":
    cmdShorten(args[0]);
    break;
  case "status":
    cmdStatus(args[0]);
    break;
  case "extract":
    cmdExtract(args.join(" "));
    break;
  case "headers":
    cmdHeaders(args[0]);
    break;
  default:
    help();
    break;
}
