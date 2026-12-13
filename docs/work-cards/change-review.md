# CR-1 | SARA change review

Genome Lab candidate for local engineering use. Base dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630.
For the owner, turn two local SARA commit IDs into an auditable review brief and
focused regression plan. Start with the first-parent comparison for PR #200.
Reduce repeated manual diff, test lookup and handoff work. No promotion,
service, owner-state writes, automatic execution of reviewed code or network.

Mandatory gates defined before implementation (all must pass):

1. Bind to an exact validated local objective, SARA origin, distinct ancestor
   and descendant full commits, and implementation version.
2. Enumerate every changed path and Git status without renames. Compare
   independently with both trees. Reject missing, extra or altered entries.
3. Assign review areas and existing target tests to every entry by explicit
   rules. Show unmatched paths for manual review. Include changed surviving
   tests. Reject a false plan even if other checks pass.
4. Verify the exact final owner-review artifact, including review-only scope,
   deterministic ordering and no unearned test, approval or release claim.
5. Demonstrate safe duplicate requests, recovery, bounded repair and repeatable
   results through the public entry point. Run focused and repository gates
   separately and disclose any outstanding failures or missing dependencies.

Use Codex for judgment and delegation and Node built-ins for reproducible
evidence. Private scratch under ignored .cache, no new memory authority.
Local delivery authorized by the request. All other use stops at owner review.
Rollback by leaving this branch, keeping evidence. Existing Constitution,
instructions, deployment, owner controls and NICO remain untouched.
