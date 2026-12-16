---
name: frijolito-artifacts
description: Prepare, inspect, version, and hand off downloadable Frijolito deliverables or artifact bundles using available host file tools and authorized Frijolito artifact operations.
---

# Frijolito artifacts

Use when the user asks for a deliverable, export, ZIP, report, design, code
package, or an existing Frijolito artifact. Preserve the user's objective and
produce the actual file when the current host provides the necessary tools.
Do not call a plan, pasted code block, or invented URL a downloadable artifact.

## Choose the right artifact path

- For existing Core artifacts, use exposed authenticated reads scoped to the
  current user and tenant. Return only authorized download/preview links.
- For a new file produced in this chat, use the host's real file-generation
  capability. This skill itself supplies no storage, rendering, execution, or
  file tool. Inspect the available capabilities before promising a format.
- Distinguish "Created in this chat" from "Stored in Frijolito Core". A local
  file is not a Core artifact or execution receipt. Persist/upload it only
  through an available authorized operation and the required user approval.

## Make the deliverable useful

1. Infer the requested format and use details already supplied. Ask only if a
   missing format, audience, or scope materially affects the result. Give the
   file a meaningful name, such as `project-brief-v1.pdf`.
2. Create the requested file, not just instructions for making it. Preserve
   source assets and attribution. Do not generate a substitute for an official
   brand asset and label it official. If a required input is unavailable, say
   which part remains provisional.
3. For an export bundle, include only the requested deliverables, relevant
   editable sources, and a short README identifying entry files and requirements.
   Add a file manifest with versions and, when available, byte counts and
   SHA-256 values. Exclude secrets, session data, private records outside scope,
   dependencies, temporary files, and unrelated repository content.
4. Validate the actual output with tools suited to its format: open/inspect
   PDFs or images, parse JSON/YAML, check ZIP integrity and contained paths,
   or run appropriate code checks. Do not claim visual inspection or execution
   when only syntax was checked. Never execute untrusted attached content as
   part of a routine preview.
5. Provide the host-returned download link and a supported preview if available.
   Do not invent a public URL, sandbox link, local path, thumbnail, or viewer.
   If the host cannot attach files, explain that exact limitation and offer an
   available export path without claiming delivery is complete.

## Handoff

Lead with the deliverable, then its download link, version, contents, and
validation status. State material limitations beside the file. For revisions,
identify the new version and what changed; preserve the previous artifact when
possible. Never silently overwrite an approved or externally stored version.

Offer only a relevant next action supported by the current host: preview,
revise, export, or submit for approval. Text links and suggested actions are
not interactive buttons. Custom MCP App UI exists only when real tool results
include a supported UI resource and the host renders it.

Read [handoff patterns](references/handoff.md) when choosing the response layout.
