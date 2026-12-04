const visitorInbox = "https://formspree.io/f/xbgyrbqo";
// Manually enter at most one consented excerpt per work (plain text only).
const featuredResponses = {};

(() => {
  const albums = "assets/photography-albums/";
  const projects = "assets/portfolio/";
  const pictures = {
    peaks: [albums + "swiss-alps-02.jpg", "A panorama of snowy Alpine peaks"],
    helicopter: [albums + "swiss-alps-01.jpg", "A red helicopter above snowy Swiss ridges"],
    sunset: [albums + "landscape-sunset-01.jpg", "A church spire silhouetted against an orange and purple sunset"],
    factory: [projects + "ev-battery-factory/images/factory-unity-cover.png", "Factory"],
    plant: [projects + "plant-companion/toppic.jpg", "Plant Companion"],
    spacecube: ["assets/projects/spacecube.jpg", "SpaceCube"],
    cable: [albums + "swiss-alps-03.jpg", "Alpine cable cars"],
    forest: [albums + "forest-portrait-01.jpg", "Forest portrait"],
    city: [albums + "city-above-01.jpg", "City from above"]
  };
  const moodPhotos = {
    Calm: ["peaks", "cable", "sunset"],
    Curious: ["city", "helicopter", "cable"],
    Hopeful: ["sunset", "peaks", "helicopter"]
  };
  const previousPhoto = new Map();
  function pickMoodPhoto(mood) {
    const options = moodPhotos[mood].filter(id => id !== previousPhoto.get(mood));
    const id = options[Math.floor(Math.random() * options.length)];
    previousPhoto.set(mood, id);
    return id;
  }
  const photoNotes = {
    "swiss-alps-01": [["The helicopter", "The ridge", "The sky"], "The red helicopter occupies a small patch of sky above a much larger white ridge."],
    "temple-wedding-03": [["The arch", "The couple", "The red walls"], "The arch frames the couple a second time inside the photograph."],
    "hanfu-light-01": [["The hand", "The light", "The trees"], "The raised hand draws a line from the figure into the golden light."]
  };

  function el(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function button(label, action) {
    const node = el("button", label);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }
  function choices(items, onSelect) {
    const group = el("div");
    group.className = "visit-choices";
    items.forEach(item => {
      const option = button(item, () => {
        for (const other of group.children) other.setAttribute("aria-pressed", String(other === option));
        onSelect(item);
      });
      option.setAttribute("aria-pressed", "false");
      group.append(option);
    });
    return group;
  }
  function field(caption, control) {
    const label = el("label", caption);
    label.append(control);
    return label;
  }
  function receipt(container, activity, work, values, prompt, sendLabel) {
    const form = el("form");
    const note = el("textarea");
    note.maxLength = 240;
    note.rows = 2;
    if (prompt) form.append(field(prompt, note));
    const consent = el("input");
    consent.type = "checkbox";
    const permission = el("label");
    permission.append(consent, " Rosaline may feature this response anonymously on this site.");
    const submit = el("button", sendLabel);
    submit.type = "submit";
    const status = el("p");
    status.setAttribute("role", "status");
    if (!visitorInbox) {
      submit.disabled = true;
      status.textContent = "Private delivery is not connected yet.";
    }
    form.append(permission, submit, status);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (submit.disabled || !visitorInbox) return;
      const payload = {activity, work, ...values(), note: note.value.trim(), may_feature: consent.checked};
      submit.disabled = true;
      status.textContent = "Sending…";
      try {
        const response = await fetch(visitorInbox, {method: "POST", headers: {"Content-Type": "application/json", Accept: "application/json"}, body: JSON.stringify(payload)});
        if (!response.ok) throw Error();
        form.replaceChildren(status);
        status.textContent = "Your response was sent privately to Rosaline.";
      } catch {
        status.textContent = "Could not send. Your response is still here. Try again.";
        submit.disabled = false;
      }
    });
    container.append(form);
    if (featuredResponses[work]) container.append(el("blockquote", featuredResponses[work]));
  }
  const dialog = el("dialog");
  dialog.className = "visit-dialog";
  dialog.setAttribute("aria-labelledby","visit-title");
  document.body.append(dialog);
  function openExperience(trigger) {
    const kind = trigger.dataset.visit;
    const title = el("h2", trigger.textContent);
    title.id = "visit-title";
    const content = el("div");
    dialog.replaceChildren(button("Close", () => dialog.close()), title, content);
    dialog.showModal();
    if (kind === "postcard") return postcard(content);
    const prompts = {
      pine: ["How are you feeling right now? Choose a mood to see a photograph from my collection. Pick it again for another view.", Object.keys(moodPhotos)],
      plant: ["How would you let a plant answer someone across the room?", ["Light","Sound","Movement"]],
      factory: ["One more minute on the factory floor. What would you inspect?", ["A machine","A buffer","An AGV"]]
    };
    const result = el("div");
    const [question, options] = prompts[kind];
    content.append(el("p", question), choices(options, choice => {
      result.replaceChildren();
      const response = {choice};
      if (kind === "pine") {
        response.photo = pickMoodPhoto(choice);
        const [src, alt] = pictures[response.photo];
        const image = el("img");
        image.src = src; image.alt = alt;
        result.append(image, el("p", "From Rosaline’s photographs · " + alt));
      }
      if (kind === "plant") {
        const img = el("img");
        [img.src, img.alt] = pictures.plant;
        const notes = {
          Light: "A separate LED signals low light. That leaves the ring free to show what is happening in the soil.",
          Sound: "After watering, the speaker reminds the person holding the watering can to have a drink too.",
          Movement: "An ultrasonic sensor measures how close you are. As you approach, a servo shakes the pot and the herb leaves wave."
        };
        result.append(img, el("p", notes[choice]));
      }
      receipt(result, kind, {pine:"Pinecone",plant:"Plant Companion",factory:"EV battery factory"}[kind], () => response, {pine:"Tell Rosaline how the photo felt (optional)",plant:"Why this choice? (optional)",factory:"What would you inspect? (optional)"}[kind], kind === "factory" ? "Send my shift note" : "Send to Rosaline");
    }), result);
  }
  document.querySelectorAll("[data-visit]").forEach(trigger => trigger.addEventListener("click", () => openExperience(trigger)));

  const lightbox = document.querySelector("[data-photo-lightbox]");
  if (lightbox) {
    const panel = lightbox.querySelector("[data-photo-response]");
    const frame = lightbox.querySelector(".visit-picture");
    const dot = frame.querySelector("i");
    lightbox.addEventListener("photo-open", event => {
      panel.replaceChildren();
      dot.hidden = true;
      frame.onclick = null;
      const work = event.detail.split("/").pop().replace(".jpg","");
      if (!photoNotes[work]) return;
      const [words, observation] = photoNotes[work];
      const invite = button("Where did your eye land?", () => {
        let selection;
        const result = el("div");
        function select(value) {
          selection = value;
          if (result.childElementCount) return;
          result.append(el("p", observation));
          receipt(result, "photo", work, () => selection, "What did you notice? (optional)", "Send my observation");
        }
        const options = choices(words, detail => {
          dot.hidden = true;
          select({detail});
        });
        panel.replaceChildren(el("p", "Touch a detail in the image, or choose one below."), options, result);
        options.firstChild.focus();
        frame.onclick = e => {
          const rect = frame.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width).toFixed(4);
          const y = ((e.clientY - rect.top) / rect.height).toFixed(4);
          dot.style.left = Number(x)*100 + "%";
          dot.style.top = Number(y)*100 + "%";
          dot.hidden = false;
          for (const item of options.children) item.setAttribute("aria-pressed","false");
          select({x,y});
        };
      });
      panel.append(invite);
    });
    lightbox.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      const nodes = [...lightbox.querySelectorAll("button:not(:disabled),input,textarea")];
      const edge = event.shiftKey ? nodes[0] : nodes.at(-1);
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? nodes.at(-1) : nodes[0]).focus();
      }
    });
  }

  function postcard(container) {
    const canvas = el("canvas");
    canvas.width = 1000; canvas.height = 680;
    canvas.setAttribute("role","img");
    const ctx = canvas.getContext("2d");
    let pair = ["factory","cable"];
    let swapped = false, revision = 0;
    const title = el("input");
    title.maxLength = 240;
    const ordered = () => swapped ? [...pair].reverse() : [...pair];
    const download = button("Save PNG", () => {
      const a = el("a");
      a.href = canvas.toDataURL("image/png"); a.download = "rosaline-postcard.png"; a.click();
    });
    const notice = el("p");
    notice.setAttribute("role","status");
    async function draw() {
      const version = ++revision;
      const ids = ordered();
      download.disabled = true;
      try {
        const images = await Promise.all(ids.map(async id => {
          const image = new Image();
          image.src = pictures[id][0]; await image.decode(); return image;
        }));
        if (version !== revision) return;
        ctx.fillStyle = "#faf7ee"; ctx.fillRect(0,0,1000,680);
        images.forEach((im,i) => {
          const scale = Math.max(465/im.width,470/im.height);
          const w = 465/scale, h = 470/scale;
          ctx.drawImage(im,(im.width-w)/2,(im.height-h)/2,w,h,28+i*479,28,465,470);
        });
        ctx.fillStyle = "#272d27"; ctx.font = "32px Georgia";
        const lines = [""];
        for (const ch of title.value.trim() || "Untitled pair") {
          if (ctx.measureText(lines.at(-1)+ch).width > 944) lines.push("");
          lines[lines.length-1] += ch;
        }
        const height = Math.min(36,132/lines.length);
        ctx.font = Math.min(32,height-2)+"px Georgia";
        lines.forEach((line,i) => ctx.fillText(line,28,516+height*(i+0.8)));
        ctx.font = "18px sans-serif"; ctx.fillText("Photographs & projects by Rosaline Xiao",28,661);
        canvas.setAttribute("aria-label",ids.map(id=>pictures[id][1]).join(" alongside ") + ". " + title.value);
        notice.textContent = ""; download.disabled = false;
      } catch {
        if (version === revision) notice.textContent = "Image unavailable. Choose a pair again.";
      }
    }
    [["factory","plant","spacecube"],["cable","forest","city"]].forEach((ids,index) => {
      const group = choices(ids.map(id=>pictures[id][1]), label => {
        pair[index] = ids.find(id=>pictures[id][1] === label); draw();
      });
      group.firstChild.setAttribute("aria-pressed","true");
      container.append(group);
    });
    title.addEventListener("input", draw);
    container.append(canvas,field("Title (optional)",title),button("Swap sides",()=>{swapped=!swapped;draw();}),download,notice);
    receipt(container,"postcard","Double postcard",()=>({pair:ordered().join(", "),title:title.value.trim()}),null,"Send my postcard");
    draw();
  }
})();
