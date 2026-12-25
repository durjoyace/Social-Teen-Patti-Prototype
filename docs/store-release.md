# Social Teen Patti store handoff

## English listing draft

**Title** Social Teen Patti

**Subtitle** Private tables with friends

**Short description** Play Teen Patti with friends, join a circle and plan a weekly game night.

**Description**

Bring your friends to a private Teen Patti table. Share a table code, join a circle and see when your group is playing. Choose a reminder for 30 minutes before game night or practice with computer players.

Play with virtual chips. There are no cash prizes, deposits or withdrawals. For adults aged 18 and over. An internet connection is required.

## Reviewer walkthrough

1. Confirm age eligibility and select Play as Guest. No password is required. Try Quick Play to start a practice table.
2. On two devices, use separate guests. Select Create friend table on the first and enter its code on the second. Both players mark themselves ready. Play a hand and check the result.
3. Join an existing circle in Circles using its private key. A host can schedule a weekly time on the web. Reminders in Settings are optional.
4. Leave the table before testing Delete account in Settings. Type DELETE and enter the password for a registered account.

## Release record and remaining checks

- EAS project [durjoyace1/social-teen-patti](https://expo.dev/accounts/durjoyace1/projects/social-teen-patti) had no prior builds or iOS or Android signing credentials at inspection. The package and bundle ID are both `com.battlegreen.socialteenpatti`. Battle Green Consulting is the selected publisher for both stores. Follow the [organization enrollment guide](enrollment/README.md). Verify current store membership independently.
- In [App Store Connect](https://appstoreconnect.apple.com/apps), check the organization and existing app record. Confirm the team and registered App ID before provisioning distribution, associated domains and push. In [Play Console](https://play.google.com/console/), check all publisher accounts for the exact package. For an existing app compare its upload certificate to the original keystore. For a confirmed first release, generate and back up a new upload key in the selected EAS project.
- Provide Firebase configuration as the GOOGLE_SERVICES_JSON EAS file variable and configure push delivery credentials. Keep private credentials outside Git. Verify the domain association files against the registered Apple App ID and Play app-signing certificate. Test invite links and foreground, background and cold-start reminders on devices.
- The public [player policies](https://social-teen-patti.vercel.app/legal.html) are a draft. Confirm support and privacy contacts, retention, permitted territories, and simulated gambling disclosures with the owner. Review account details, play history, device identifiers, push tokens and diagnostics against actual SDK usage before completing privacy forms. Capture real device screenshots of the lobby, table and circles.
- From packages/mobile, run `npm run build:preview -- --platform all` for device QA. After verifying signing and store records, use `npm run build:production -- --platform all`. The profiles target Android App Bundle and iOS Release. Keep submission separate and verify build numbers against store history.
