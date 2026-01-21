// Welcome page logic

document.addEventListener('DOMContentLoaded', () => {
  const getStartedBtn = document.getElementById('getStartedBtn');

  getStartedBtn.addEventListener('click', () => {
    // Close the welcome page
    window.close();
  });
});
