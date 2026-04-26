// Mobile nav toggle, used by every page.
document.addEventListener("DOMContentLoaded", function () {
  var nav = document.querySelector(".nav");
  var btn = document.querySelector(".nav-toggle");
  if (!nav || !btn) return;
  btn.addEventListener("click", function () {
    nav.classList.toggle("open");
  });

  // mark current page link active
  var here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var target = (a.getAttribute("href") || "").split("/").pop();
    if (target === here) a.classList.add("active");
  });
});
