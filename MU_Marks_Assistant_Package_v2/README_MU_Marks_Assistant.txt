MU MARKS ASSISTANT - DYNAMIC COMPONENT SELECTOR
Version: 0.2.0

FILES
1. MU_Marks_Assistant.user.js - Tampermonkey userscript.
2. MU_Marks_Input_Template.csv - Same two-column CSV format as before.

INSTALLATION
1. Install the Tampermonkey browser extension.
2. Open the .user.js file in your browser and choose Install in Tampermonkey.
3. Log in to the Marwadi University portal manually. The script does not read or store your password and does not bypass login, OTP or CAPTCHA.
4. Open MU Exam Marks Entry (ExamMarksEntry.aspx) and reload the page.

HOW TO USE
1. The assistant scans the current page for all visible Get Student examination rows.
2. It builds a dynamic radio-button list from the page's actual HTML. Each option displays the class, exam/component, subject, subject code, semester, part, date and maximum marks when those values are present.
3. Select exactly one radio option. For example, if TW appears for ET1, ET2 and ET3, each class/component row is a separate option.
4. Upload the CSV or paste the two columns from Excel. The CSV format is unchanged:

   Enrollment No,Marks
   ENR001,18
   ENR002,21
   ENR003,ABSENT

5. Click Open selected component / Get Student. The script clicks that exact row's original Get Student button. The portal may refresh or update its student popup.
6. When the student table is detected, the script attempts to open the match preview. If it does not open automatically, wait for the student list and click Preview & Match Students.
7. Review the class/component details and every matched mark. Edit proposed marks in the preview if needed.
8. Click Confirm, Fill & Save All only after checking the preview. The script fills the matched rows and clicks the portal's original Save All button.
9. Verify the portal's own response and the saved marks. The script does not claim a save succeeded merely because the button was clicked.

MATCHING AND SAFETY
- Student rows are matched by enrolment number, not row position.
- Student counts are dynamic; there is no hard-coded number of rows.
- CSV records not present in the selected component are ignored and listed in the preview.
- Portal students with no matching CSV record are left unchanged.
- Duplicate enrolment numbers in the CSV, ambiguous portal rows, unidentified marks fields, missing Save All button, or invalid marks stop the save process.
- Marks must be whole numbers or ABSENT. ABSENT is converted to the portal's -1 convention.
- Existing marks are not overwritten unless the user explicitly enables the overwrite checkbox in the preview.
- The script does not automate login, bypass access controls, or send CSV data to an external service.

IMPORTANT LIVE-PORTAL VALIDATION
The supplied HTML snapshot includes the subject/exam listing, dynamic Get Student buttons and Save All control, but it does not include the student table generated after Get Student. Therefore the component selector is based on the supplied page structure, while the generated student table and marks field must still be validated on the live portal before actual use.

If student detection fails:
1. Open the desired component and wait until the student popup appears.
2. Click Copy form diagnostics in the assistant.
3. Send the copied diagnostics and, if possible, the HTML of the generated student table (remove any student names/enrolment numbers before sharing if they are not needed).

Do not use the script for a real marks submission until the live page's student table and marks input field have been verified. Test with a small authorised set first.
