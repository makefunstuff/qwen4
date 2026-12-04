/* PECKISH — tray slip interactions. Vanilla JS, no dependencies. */

(function () {
  "use strict";

  var tray = {};          // name -> {price, qty}
  var order = [];         // names, keep insertion order
  var submitted = false;

  var menu = document.getElementById("menu");
  var list = document.getElementById("tray-list");
  var empty = document.getElementById("tray-empty");
  var totalOut = document.getElementById("tray-total");
  var sendBtn = document.getElementById("tray-send");
  var perioWrap = document.getElementById("tray-perio-wrap");
  var perioBox = document.getElementById("tray-perio");

  function money(n) { return n.toFixed(2); }

  function add(name, price) {
    if (submitted) return;
    if (!tray[name]) { tray[name] = { price: price, qty: 0 }; order.push(name); }
    tray[name].qty += 1;
    render();
  }

  function bump(name, d) {
    if (submitted || !tray[name]) return;
    tray[name].qty += d;
    if (tray[name].qty <= 0) {
      delete tray[name];
      order = order.filter(function (n) { return n !== name; });
    }
    render();
  }

  function render() {
    list.innerHTML = "";
    var total = 0, count = 0;

    if (order.length === 0) {
      list.appendChild(empty);
      empty.hidden = false;
    } else {
      empty.hidden = true;
      order.forEach(function (name) {
        var it = tray[name];
        total += it.price * it.qty;
        count += it.qty;
        var li = document.createElement("li");
        li.className = "tray-item";

        var label = document.createElement("span");
        label.textContent = name + "  " + money(it.price * it.qty);

        var qty = document.createElement("span");
        qty.className = "tray-qty";
        var minus = document.createElement("button");
        minus.type = "button"; minus.textContent = "−";
        minus.setAttribute("aria-label", "less " + name);
        var val = document.createElement("b"); val.textContent = it.qty;
        var plus = document.createElement("button");
        plus.type = "button"; plus.textContent = "+";
        plus.setAttribute("aria-label", "more " + name);
        minus.addEventListener("click", function () { bump(name, -1); });
        plus.addEventListener("click", function () { bump(name, +1); });
        qty.appendChild(minus); qty.appendChild(val); qty.appendChild(plus);

        li.appendChild(label); li.appendChild(qty);
        list.appendChild(li);
      });
    }

    // promo: dip flight free for the first hundred
    var freeDip = perioBox.checked && tray["The Dip Flight"];
    if (freeDip) total -= tray["The Dip Flight"].price * tray["The Dip Flight"].qty;
    total = Math.max(0, total);

    totalOut.textContent = money(total);
    perioWrap.hidden = order.length === 0;
    sendBtn.disabled = count === 0 || submitted;
  }

  menu.addEventListener("click", function (e) {
    var dish = e.target.closest(".dish");
    if (!dish) return;
    dish.classList.add("dish--in");
    add(dish.dataset.name, parseFloat(dish.dataset.price));
  });

  perioBox.addEventListener("change", render);

  sendBtn.addEventListener("click", function () {
    submitted = true;
    var stamp = document.createElement("span");
    stamp.className = "tray-stamp";
    stamp.textContent = "Seen — at the counter";
    sendBtn.appendChild(stamp);
    setTimeout(function () {
      sendBtn.disabled = true;
      sendBtn.blur();
    }, 0);
    render();
  });

  // counter no. 2 signup
  var form = document.getElementById("counter-list");
  var done = document.getElementById("counter-list-done");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    form.hidden = true;
    done.hidden = false;
  });

  render();
})();
