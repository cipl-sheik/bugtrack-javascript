const iframe = document.createElement('iframe');

iframe.srcdoc = `
  <script>
    try {
      throw new Error('iframe root error', {
        cause: new Error('iframe cause error'),
      });
    } catch (error) {
      parent.BugTrack.captureException(error);
    }
  <\/script>
`;

document.body.appendChild(iframe);
