/**
 * thank-you-conversion.js
 * Fires a Google Ads purchase conversion when the thank-you page loads.
 * This is the strongest conversion signal — user has paid $20 and landed here.
 *
 * Include this script ONLY on thank-you.html.
 */
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    if (window.calbyFireConversion) {
      // Value = $20 application fee
      window.calbyFireConversion(20.0, 'USD');
    }
  });
})();
