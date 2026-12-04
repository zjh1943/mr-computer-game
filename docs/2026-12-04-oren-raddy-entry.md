# Selected Oren / Raddy opening

When either Oren or Raddy is selected in a track whose opening opponent cast contains both:
- Our selected singer starts on the right, the other singer on the left. Hide the duplicate of our singer from the source opponent group.
- The first new opponent character event ends this opening. The partner walks from its last measured screen position to our side over 950ms, then the regular two-singer response applies.
- Opening response vocals use the selected singer only; both selected instruments are scheduled after the guest change.
- Selecting the opposite character mirrors the behavior. Source charts, original-role events, other selected pairs and unselected original performances retain their existing rules.

Validation: 16 character-choice tests; source chart comparisons (Colorful Bunch, BF Mix, Erect); duet routing check. In-app browser verified Oren opening, Raddy opening, incoming Clukr/Vineria, partner traversal and completed duo. A local fixture slowed only the traversal to inspect it. The fixture is not part of deployment.

An additional legacy `verify-dance-hold-and-source-voices.js` check fails because it searches for `changePlayerBalance(1)` and a 20261023 cache revision. HEAD before this work already lacks that exact holding string; current hold/scoring logic was not changed here.
