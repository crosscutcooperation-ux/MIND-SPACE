# Changes from the voice walkthrough

The user authorized applying these changes during the call. Calendar details and session preparation are now connected. Browser audio recording is implemented; automatic transcription and Google event creation remain unconnected.

- Calendar: selecting a date lists its appointments. Appointment details show the selected client, date and time, appointment notes, agreed actions, and the saved Google Meet link.
- Join Meet leads to a session preparation page for that specific client and appointment.
- The preparation page displays the client identity and requires the consultant to confirm that the participant has granted recording consent before enabling Open Google Meet.
- Participant consent is distinct from the browser's permission to capture a tab and microphone. Confirmed consent must not imply that browser permission has been granted or recording has started.
- Proposed browser recording: open Meet in a separate tab, return to the CRM, start capture through a deliberate click, choose the Meet tab with shared audio in the browser picker, and save audio only. Browser and OS support must be checked. Show a clear recording indicator and pause/stop controls. Detect missing audio tracks.
- The session page offers an explicit microphone checkbox, off by default, so the consultant can choose whether to include their voice.
- Session-title dropdown preference remains unclear; leave the current text field until clarified.
