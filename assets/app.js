const audio = document.getElementById("audio");

let tracks = [];
let localTracks = [];
let favourites = JSON.parse(localStorage.getItem("mw-favourites") || "[]");
let queue = [];
let currentIndex = -1;

const $ = (id) => document.getElementById(id);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = String(Math.floor(seconds % 60)).padStart(2, "0");
  return mins + ":" + secs;
}

function render(list) {
  queue = list;
  const results = $("results");
  results.replaceChildren();

  if (!list.length) {
    results.textContent = "No songs found. Search online or add local music.";
    return;
  }

  list.forEach((track, index) => {
    const card = document.createElement("div");
    card.className = "card";

    const img = document.createElement("img");
    img.src = track.artwork || "https://placehold.co/300x200/1769e8/ffffff?text=Music";
    img.alt = "Album cover";

    const title = document.createElement("h3");
    title.textContent = track.title;

    const artist = document.createElement("p");
    artist.textContent = track.artist;

    const playButton = document.createElement("button");
    playButton.textContent = "▶ Play";
    playButton.addEventListener("click", () => playTrack(index));

    const favButton = document.createElement("button");
    favButton.textContent = favourites.includes(track.id) ? "♥ Saved" : "♡ Favourite";
    favButton.addEventListener("click", () => toggleFavourite(track));

    card.append(img, title, artist, playButton, favButton);
    results.appendChild(card);
  });
}

function playTrack(index) {
  const track = queue[index];
  if (!track) return;

  currentIndex = index;
  audio.src = track.src;
  audio.play().catch(() => {
    alert("This track could not be played. Please try another song.");
  });

  $("nowTitle").textContent = track.title;
  $("nowArtist").textContent = track.artist;
  $("play").textContent = "Ⅱ";
}

function toggleFavourite(track) {
  if (favourites.includes(track.id)) {
    favourites = favourites.filter(id => id !== track.id);
  } else {
    favourites.push(track.id);
  }

  localStorage.setItem("mw-favourites", JSON.stringify(favourites));
  renderCurrentTab();
}

function renderCurrentTab() {
  const tab = document.querySelector("nav button.active");
  const name = tab ? tab.dataset.tab : "discover";

  if (name === "local") {
    $("sectionTitle").textContent = "My Library";
    render(localTracks);
  } else if (name === "favorites") {
    $("sectionTitle").textContent = "Favourites";
    render([...tracks, ...localTracks].filter(t => favourites.includes(t.id)));
  } else {
    $("sectionTitle").textContent = "Discover Music";
    render(tracks);
  }
}

async function search() {
  const query = $("search").value.trim();
  if (!query) return;

  $("results").textContent = "Searching songs...";

  try {
    const url =
      "https://itunes.apple.com/search?term=" +
      encodeURIComponent(query) +
      "&media=music&entity=song&limit=25";

    const response = await fetch(url);
    if (!response.ok) throw new Error("Search failed");

    const data = await response.json();

    tracks = data.results
      .filter(song => song.previewUrl)
      .map(song => ({
        id: String(song.trackId),
        title: song.trackName,
        artist: song.artistName,
        artwork: song.artworkUrl100,
        src: song.previewUrl
      }));

    document.querySelectorAll("nav button").forEach(b => {
      b.classList.remove("active");
    });

    $("sectionTitle").textContent = "Search Results";
    render(tracks);
  } catch (error) {
    $("results").textContent = "Online search failed. Check your internet and try again.";
  }
}

$("searchBtn").addEventListener("click", search);

$("search").addEventListener("keydown", event => {
  if (event.key === "Enter") search();
});

$("fileInput").addEventListener("change", event => {
  Array.from(event.target.files).forEach(file => {
    localTracks.push({
      id: "local-" + Date.now() + "-" + Math.random(),
      title: file.name,
      artist: "Your device",
      artwork: "",
      src: URL.createObjectURL(file)
    });
  });

  renderLocalList();
  $("sectionTitle").textContent = "My Library";
  render(localTracks);
});

function renderLocalList() {
  const list = $("localList");
  list.replaceChildren();

  localTracks.forEach((track, index) => {
    const item = document.createElement("p");
    item.textContent = track.title + " ";

    const button = document.createElement("button");
    button.textContent = "▶ Play";
    button.addEventListener("click", () => {
      queue = localTracks;
      playTrack(index);
    });

    item.appendChild(button);
    list.appendChild(item);
  });
}

$("play").addEventListener("click", () => {
  if (!audio.src) return;

  if (audio.paused) {
    audio.play();
    $("play").textContent = "Ⅱ";
  } else {
    audio.pause();
    $("play").textContent = "▶";
  }
});

$("next").addEventListener("click", () => {
  if (queue.length) {
    playTrack((currentIndex + 1) % queue.length);
  }
});

$("prev").addEventListener("click", () => {
  if (queue.length) {
    playTrack((currentIndex - 1 + queue.length) % queue.length);
  }
});

audio.addEventListener("ended", () => {
  if (queue.length) {
    playTrack((currentIndex + 1) % queue.length);
  }
});

audio.addEventListener("timeupdate", () => {
  $("elapsed").textContent = formatTime(audio.currentTime);
  $("duration").textContent = formatTime(audio.duration);
  $("seek").value = audio.duration
    ? (audio.currentTime / audio.duration) * 100
    : 0;
});

$("seek").addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = audio.duration * $("seek").value / 100;
  }
});

$("volume").addEventListener("input", () => {
  audio.volume = Number($("volume").value);
});

audio.volume = 0.8;

document.querySelectorAll("nav button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach(b => {
      b.classList.remove("active");
    });

    button.classList.add("active");
    renderCurrentTab();
  });
});
