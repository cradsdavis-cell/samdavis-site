// lib/testimonialsRender.js — client-side proof strip.
// Renders into any <section data-testimonials hidden> when 1+ REAL client
// quotes exist, and unhides it. Empty by design on ship.
//
// ⚠️  HONESTY RULE: real, attributable client quotes ONLY. Never invent one.
//     The strip stays hidden until a genuine quote is added here.
//
// To add a quote, drop an object into TESTIMONIALS below:
//   { quote: "what they said (no surrounding quote marks)",
//     name:  "Abbey",
//     role:  "founder, [business]",      // optional
//     link:  "https://linkedin.com/...", // optional — public post to link the name to
//     photo: "/lib/img/abbey-pantano.jpg" } // optional — headshot beside the name
// Renders from 1. Set an optional heading per anchor with data-heading="…".
// Every strip shows every quote (Sam, 12 Nov 2026: "ALL of the testimonials
// need to be listed"); the per-page pick that showed one or two is gone.
'use strict';

(function () {
  /** @type {{quote:string,name:string,role?:string,link?:string,photo?:string}[]} */
  var TESTIMONIALS = [
    {
      quote: "I came in a confident ChatGPT user, new to what AI could really do for my business. A few sessions later I'm building production shotlists with moodboards, quote templates and pitch decks from scratch, on real client work, and saving myself a good 10 hours a week. Sam meets you exactly where you are.",
      name: "Alex Mills",
      role: "Founder, Alex Mills Social",
      photo: "/lib/img/alex-mills.jpg"
    },
    {
      quote: "Sam came into my life during a period of intense overwhelm and chaos for me as a consultant, coach and business founder. I was the bottleneck for everything and juggling so much that I kept dropping balls and lost a few major opportunities as a result. Sam came on board as my AI mentor and it's honestly changing my life. The EA tool we built together has become my support system, second brain and connective tissue for me, my team and my business. I recommend Sam's AI EA system to every business owner I know. This is an investment you will never regret.",
      name: "Abbey Pantano",
      role: "Founder, The Impact Collab",
      photo: "/lib/img/abbey-pantano.jpg"
    },
    {
      quote: "After my first block with Sam I booked a second one on the spot, and told him to put his price up. For what he helps you do, he's worth a lot more than he charges.",
      name: "Samantha Philpot",
      role: "Founder, Find Your People",
      photo: "/lib/img/samantha-philpot.jpg"
    },
    {
      // Her own written testimonial, emailed 12 Dec 2026 ("As promised, here's a
      // testimonial. Feel free to trim it to suit."), word for word; replaces the
      // 21 Oct feedback-form quote. Quote permission: "Yes, with my name" (form).
      quote: "I came to Sam wanting AI to take on real work across my three businesses, but I wasn't sure how to get there. Over four one-hour sessions he set me up on Crads AI, his open-source system for building your own AI assistant. It runs on my own server, so the setup is mine, and it connects to my email, Asana and the other systems I use every day. What I valued most was how Sam explained things. The way my brain works, I gather the pieces and then it clicks, and Sam's sessions gave me those pieces. My assistant now sorts my three inboxes each morning, has cleaned up my AfriBeads stockist data, and pulls together packing slips for wholesale orders straight from my emails. It has let me start on a backlog of work I'd had to accept I couldn't get done. The extra capacity I now have is equal to at least one staff member, if not more. When something has needed fixing since, Sam has jumped on a call to sort it out. I'd recommend him to any founder who wants AI doing practical work in their business.",
      name: "Nim Zappert",
      role: "Founder, Authentic Selling and AfriBeads",
      photo: "/lib/img/nim-zappert.jpg"
    },
    // Aarti Soni approved her own 188-word version and her name by email on
    // 24 Nov 2026 ("Yes, you can use my name as suggested"). Sam told her the
    // site would use just her two examples; this is those two paragraphs, word
    // for word. Photo: her LinkedIn headshot, on her yes by email 25 Nov 2026
    // ("Happy for you to take LinkedIn"), cropped to 256px like the others.
    {
      quote: "First, about five hours before a meeting, an advisor asked us for a custom presentation. Our AI assistant researched the client, proposed concepts, updated a copy of our deck and created mock-ups for two of the options. I didn't need to make a single change to the mock-ups. That's saving us a minimum of two hours per presentation. We also created a master activation pack for brands on our platform, covering different forms of content. I then asked the agent to use that master to create a tailored pack for a brand partner in a new folder. Within minutes, it had created the pack with the relevant information about the brand and the charities it supports.",
      name: "Aarti Soni",
      role: "Co-founder, Tap4Change",
      photo: "/lib/img/aarti-soni.jpg"
    },
    // House style (4 Nov 2026): em dashes in quotes become commas, words unchanged.
    // Held back 23 Nov 2026 (Sam): the two anonymous quotes made readers discount
    // the named ones, so every strip shows the four named quotes. Kept here, word
    // for word, in case Sam brings them back:
    // // Anonymous by the client's choice ("Looking back" feedback form, Oct 2026).
    // // Keep the role generic so the quote can't be traced back to them.
    // {
    // quote: "It means I can manage skills I don't have by myself, without needing to hire them. AI has built most of my business functions, and guided me on decisions I knew nothing about.",
    // name: "Anonymous client",
    // role: "Founder, small business"
    // },
    // {
    // quote: "The concept of a second brain was new to me, and I find it revolutionary and empowering.",
    // name: "Anonymous client",
    // role: "Small-business owner"
    // },
  ];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function cardHTML(t) {
    var name = '<span class="t-name">' + esc(t.name) + '</span>';
    if (t.link) {
      name = '<a href="' + esc(t.link) + '" target="_blank" rel="noopener">' + name + '</a>';
    }
    var role = t.role ? '<span class="t-role">' + esc(t.role) + '</span>' : '';
    var photo = t.photo
      ? '<img class="testimonial-photo" src="' + esc(t.photo) + '" alt="' + esc(t.name) + '" width="52" height="52" loading="lazy">'
      : '';
    return '<figure class="testimonial-card">'
      + '<blockquote>' + esc(t.quote) + '</blockquote>'
      + '<figcaption class="attribution">' + photo
      + '<span class="attribution-text">' + name + role + '</span>'
      + '</figcaption>'
      + '</figure>';
  }

  function render() {
    var anchors = document.querySelectorAll('[data-testimonials]');
    if (!anchors.length) return;
    var valid = TESTIMONIALS.filter(function (t) { return t && t.quote && t.name; });
    if (valid.length < 1) return; // no real proof yet → leave the strip hidden
    anchors.forEach(function (el) {
      var cards = valid.map(cardHTML).join('');
      var heading = el.getAttribute('data-heading') || 'What clients say';
      // The same slow carousel as the homepage (Sam, 12 Nov 2026); lib/site.js
      // clones the cards for the loop and shows the Pause button.
      el.innerHTML = '<h2>' + esc(heading) + '</h2>'
        + '<div class="t-carousel" data-carousel><div class="t-track">' + cards + '</div></div>'
        + '<button class="t-carousel-toggle" type="button" aria-pressed="false" hidden>Pause</button>';
      el.hidden = false;
    });
    if (window.cradsInitCarousel) window.cradsInitCarousel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
