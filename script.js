function cdApp() {
  return {
    query: "",
    status: "READY",
    results: [],
    showResults: false,
    albumTitle: "ALBUM TITLE",
    artistName: "ARTIST NAME",
    year: "2026",
    label: "Label",
    artUrl: "",
    tracks: [],
    spineText: "",
    qrUrl: "",
    scale: 1,
    config: {
      font: "modern",
      bgMode: "blur",
      spineMode: "art",
      accentColor: "#111111",
    },

    init() {
      this.handleResize();
      window.addEventListener("resize", () => this.handleResize());
    },
    handleResize() {
      const wrapper = document.getElementById("preview-wrapper");
      // Check if wrapper exists to prevent errors on initial load if DOM isn't ready
      if (wrapper) {
        this.scale = Math.min((wrapper.clientWidth - 40) / 1123, 1);
      }
    },
    async searchAlbum() {
      if (!this.query) return;
      this.status = "SEARCHING...";

      try {
        // Updated: Call local Vercel API instead of JSONP
        const params = new URLSearchParams({
          endpoint: "search",
          term: this.query,
          entity: "album",
          limit: "20",
        });

        const res = await fetch(`/api/itunes?${params.toString()}`);
        if (!res.ok) throw new Error("Search failed");

        const data = await res.json();
        this.results = data.results;
        this.showResults = true;
        this.status = "RESULTS LOADED";
      } catch (e) {
        console.error(e);
        this.status = "ERROR";
      }
    },
    async selectAlbum(album) {
      this.showResults = false;
      this.artUrl = album.artworkUrl100.replace("100x100bb", "1000x1000bb");
      this.albumTitle = album.collectionName;
      this.artistName = album.artistName;
      this.year = new Date(album.releaseDate).getFullYear();
      this.label = album.copyright || "Official Release";
      this.spineText = `${this.artistName} — ${this.albumTitle}`;

      try {
        // Updated: Call local Vercel API instead of JSONP
        const params = new URLSearchParams({
          endpoint: "lookup",
          id: album.collectionId,
          entity: "song",
        });

        const res = await fetch(`/api/itunes?${params.toString()}`);
        const tData = await res.json();

        this.tracks = tData.results.filter((x) => x.wrapperType === "track");
        this.qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(album.collectionViewUrl)}`;
        document.title = `${this.artistName} - ${this.albumTitle}`;
        this.status = "READY";
      } catch (e) {
        console.error(e);
        this.status = "ERROR LOADING TRACKS";
      }
    },
    // jsonp function removed as it is no longer needed
    formatTime(ms) {
      const m = Math.floor(ms / 60000),
        s = Math.floor((ms % 60000) / 1000);
      return `${m}:${s.toString().padStart(2, "0")}`;
    },
    get currentFonts() {
      const f = {
        modern: {
          head: "'Oswald', sans-serif",
          body: "'Roboto Condensed', sans-serif",
        },
        serif: {
          head: "'Playfair Display', serif",
          body: "'Playfair Display', serif",
        },
        mono: {
          head: "'Courier Prime', monospace",
          body: "'Courier Prime', monospace",
        },
        marker: {
          head: "'Permanent Marker', cursive",
          body: "'Roboto Condensed', sans-serif",
        },
      };
      return f[this.config.font];
    },
    get textColor() {
      if (this.config.bgMode === "blur") return "white";
      const rgb = this.config.accentColor
        .match(/[A-Za-z0-9]{2}/g)
        .map((v) => parseInt(v, 16));
      return rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 186
        ? "black"
        : "white";
    },
    get borderColor() {
      return this.textColor === "black"
        ? "rgba(0,0,0,0.1)"
        : "rgba(255,255,255,0.2)";
    },
  };
}
