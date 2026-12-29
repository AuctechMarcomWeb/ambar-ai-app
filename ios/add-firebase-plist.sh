#!/bin/bash
# Adds GoogleService-Info.plist (Firebase iOS config) to the AmberAIApp Xcode target.
# Usage:  ./add-firebase-plist.sh [path/to/GoogleService-Info.plist]
#         (default: ios/AmberAIApp/GoogleService-Info.plist, else newest one in ~/Downloads)
set -euo pipefail
cd "$(dirname "$0")"

EXPECTED_BUNDLE="com.amberaiapp"
DEST="AmberAIApp/GoogleService-Info.plist"

SRC="${1:-}"
if [ -z "$SRC" ]; then
  if [ -f "$DEST" ]; then
    SRC="$DEST"
  else
    # newest GoogleService-Info*.plist in Downloads whose bundle id matches
    while IFS= read -r f; do
      b=$(/usr/libexec/PlistBuddy -c 'Print :BUNDLE_ID' "$f" 2>/dev/null || true)
      if [ "$b" = "$EXPECTED_BUNDLE" ]; then SRC="$f"; break; fi
    done < <(ls -t "$HOME"/Downloads/GoogleService-Info*.plist 2>/dev/null)
  fi
fi

if [ -z "$SRC" ] || [ ! -f "$SRC" ]; then
  echo "❌ GoogleService-Info.plist for $EXPECTED_BUNDLE not found."
  echo "   Download it from Firebase Console → amberaiapp → Project settings → iOS app."
  exit 1
fi

BUNDLE=$(/usr/libexec/PlistBuddy -c 'Print :BUNDLE_ID' "$SRC" 2>/dev/null || true)
PROJECT=$(/usr/libexec/PlistBuddy -c 'Print :PROJECT_ID' "$SRC" 2>/dev/null || true)
if [ "$BUNDLE" != "$EXPECTED_BUNDLE" ]; then
  echo "❌ Wrong file: BUNDLE_ID is '$BUNDLE' (project '$PROJECT'), expected '$EXPECTED_BUNDLE'."
  exit 1
fi
echo "✅ $SRC → bundle $BUNDLE, project $PROJECT"

if [ "$SRC" != "$DEST" ]; then cp "$SRC" "$DEST"; fi

ruby <<'RUBY'
require "xcodeproj"
project = Xcodeproj::Project.open("AmberAIApp.xcodeproj")
target  = project.targets.find { |t| t.name == "AmberAIApp" } or abort("target AmberAIApp not found")
group   = project.main_group.find_subpath("AmberAIApp", false) || project.main_group
name    = "GoogleService-Info.plist"
ref = group.files.find { |f| f.path.to_s.end_with?(name) } || group.new_reference(File.expand_path("AmberAIApp/#{name}")).tap { |r| r.name = name }
if target.resources_build_phase.files_references.include?(ref)
  puts "ℹ️  Already in Copy Bundle Resources"
else
  target.add_resources([ref])
  puts "✅ Added to Copy Bundle Resources of AmberAIApp"
end
project.save
RUBY

echo "Done. In Xcode: Product → Clean Build Folder (⇧⌘K), then Run."
