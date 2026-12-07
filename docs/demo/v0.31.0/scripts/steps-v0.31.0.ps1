# -StepsFile for slot-run.ps1 (D442 slot): one step that runs the v0.31.0 Demo runner once, from the app tree.
# Call from the tool tree (-BaseRoot = the tool tree, which holds this file and the merged scripts); -Root is the app tree
# (a build of the tag target) and is the step's working directory. Port: set ERP_DEMO_PORT to the slot's approved port
# (the same one given to slot-run -Ports); it is never 4173.
param([string] $OutDir, [string] $Root, [string] $BaseRoot)
$port = [int]$env:ERP_DEMO_PORT
if (-not $port -or $port -eq 4173) { throw "set ERP_DEMO_PORT to the slot's approved port (never 4173)" }
$runner = Join-Path $BaseRoot "docs/demo/v0.31.0/scripts/run-v0.31.0.ps1"
@(@{ name = "demo-v0.31.0"; dir = $Root; file = "pwsh"; args = "-NoProfile -File `"$runner`" -Shots `"$(Join-Path $OutDir 'shots')`" -Port $port"; env = @{} })
