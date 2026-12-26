# Test rules (agreed with the owner)

Run `npm test`. Tests are in `sts/js/tests/` (`tests.js`, `ed-tests.js`); the same tests run in the browser at `sts/tests.html`.

1. Adding content (a role, goal, task, part or map) must not fail a test. Test a rule over every item; never pin how many there are or list them all.
2. No balance checks in the test suite: balancing is separate work. The dormant ones run only with `BALANCE=1 npm test`.
3. `sts/js/data/decisions.js` is edited by hand and is the source of role data.
4. Do not test exact interface wording. Check the outcome; where the reason matters, match an id or a number in the message.
5. When an intended change breaks a test, update or delete the test without asking, and list each one in the reply.
6. Exact numbers are for rules, with inputs the test sets itself, not for values that may be tuned.
