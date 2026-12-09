#!/bin/bash
# Serves the scratch copy of the Hadji console with Next's own dev server (Turbopack).
cd /tmp/screens/hadji/apps/hadji-app
export AUTH_SECRET=screenshot-scratch-not-a-secret NEXT_TELEMETRY_DISABLED=1 HADJI_TELEMETRY_DISABLED=1
exec npx next dev --port 3900
