MU MARKS ASSISTANT - DYNAMIC COMPONENT SELECTOR
Version: 0.2.5

PACKAGE CONTENTS
1. MU_Marks_Assistant.user.js - Complete Tampermonkey userscript.
2. MU_Marks_Input_Template.csv - Two-column CSV marks template (same format as previous versions).
3. README_MU_Marks_Assistant.txt - Installation, operation and troubleshooting instructions.

INSTALLATION
1. Install the Tampermonkey browser extension.
2. In Chrome, open chrome://extensions/ and open Tampermonkey Details. Enable Allow User Scripts where that option is available. If your browser/extension version does not show this option, check Tampermonkey's current installation guidance.
3. Ensure Tampermonkey Site access allows academic.marwadiuniversity.ac.in.
4. Open MU_Marks_Assistant.user.js in the browser and choose Install in Tampermonkey.
5. Log in to the Marwadi University portal manually. This script does not read or store your password and does not bypass login, OTP or CAPTCHA.
6. Open MU Exam Marks Entry:
   https://academic.marwadiuniversity.ac.in:553/ExamMarksEntry.aspx
7. Reload the page. The MU Marks Assistant panel should appear at the bottom-right.

HOW TO USE
1. The assistant scans the current page for visible Get Student examination rows.
2. It builds radio-button options dynamically from the page HTML. Each option displays the class, exam/component, subject, subject code, semester, part, date and maximum marks when available.
3. Select exactly one class/component option. If TW exists for ET1, ET2 and ET3, each detected row appears as a separate option.
4. Upload the CSV or paste the two columns from Excel. The CSV format is unchanged:

   Enrollment No,Marks
   ENR001,18
   ENR002,21
   ENR003,ABSENT

5. Click Open selected component / Get Student. The script clicks that exact row's original Get Student button.
6. Wait for the portal's student list to load. The assistant attempts to open the match preview automatically. If it does not, click Preview & Match Students.
7. Review the selected class/component and every matched enrolment number and mark. You can edit proposed marks in the preview.
8. Click Confirm, Fill & Save All only after checking the preview. The script fills the matched rows and invokes the portal's original Save All control.
9. Verify the portal's own response and confirm the marks were saved. A button click alone is not treated as proof of successful saving.

MATCHING AND SAFETY
- Students are matched by enrolment number, not row position.
- Student counts are dynamic; no fixed row count is assumed.
- CSV records not present in the selected component are listed as unmatched and ignored.
- Portal students without a matching CSV record are left unchanged.
- Duplicate input enrolment numbers, ambiguous portal rows, unidentified marks fields, missing Save All control, or invalid marks stop the save process.
- Marks must be whole numbers or ABSENT. ABSENT is mapped to the portal's -1 convention.
- Existing marks are not overwritten unless the user explicitly enables the overwrite option in the preview.
- CSV data remains in the current browser tab's session storage; it is not transmitted to an external service.
- Login remains manual. The script does not store credentials or bypass access controls.

TROUBLESHOOTING
If the panel does not appear:
1. Confirm the script is enabled in Tampermonkey.
2. Confirm Tampermonkey is allowed to run on academic.marwadiuniversity.ac.in.
3. Confirm the current URL uses the exact ExamMarksEntry.aspx path on port 553.
4. Reload the page after changing extension permissions.
5. Open Tampermonkey Dashboard and check whether the script shows an execution error.

If the class/component list is empty:
1. Wait for the subject list to load and click Rescan page.
2. Confirm the page contains visible Get Student buttons.
3. Click Copy form diagnostics and share the output.

If the student table or marks field is not detected:
1. Open the desired component and wait for the student popup to appear.
2. Click Copy form diagnostics.
3. Share the diagnostics and, if possible, a sanitized copy of the generated student-table HTML. Remove student names/enrolment numbers before sharing if they are not needed.
4. Do not proceed with real marks until the generated student table and marks input field have been verified.

KNOWN VALIDATION LIMITATION
The supplied HTML snapshot contains the subject/exam listing, Get Student buttons, and Save All control, but not the student table generated after Get Student. Component scanning is based on the supplied page structure. Student-table matching and marks-field selection therefore require validation on the live portal before actual use. Test first with a small authorised set and verify the portal's saved result.

VERSION 0.2.5 CHANGES
- Adds the credit line "Created by Niraj Bhagchandani" inside the MU Marks Assistant menu.
- Retains the ASP.NET AJAX PageRequestManager integration accessed through window['Sys'].
- Retains explicit braces in the parseInput if/else block and other multiline branches.
- Preserves the existing CSV format and enrolment-number matching workflow.

VALIDATION PERFORMED
- Node.js syntax check: passed.
- ZIP archive integrity check: passed after packaging.
- ESLint executable is not installed in the build environment, so a full ESLint run could not be performed. The two reported ESLint issues have been addressed in the source.
