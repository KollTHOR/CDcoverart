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
      this.scale = Math.min((wrapper.clientWidth - 40) / 1123, 1);
    },
    async searchAlbum() {
      if (!this.query) return;
      this.status = "SEARCHING...";
      const data = await this.jsonp(
        `https://itunes.apple.com/search?term=${encodeURIComponent(this.query)}&entity=album&limit=20`,
      );
      this.results = data.results;
      this.showResults = true;
      this.status = "RESULTS LOADED";
    },
    async selectAlbum(album) {
      this.showResults = false;
      this.artUrl = album.artworkUrl100.replace("100x100bb", "1000x1000bb");
      this.albumTitle = album.collectionName;
      this.artistName = album.artistName;
      this.year = new Date(album.releaseDate).getFullYear();
      this.label = album.copyright || "Official Release";
      this.spineText = `${this.artistName} — ${this.albumTitle}`;
      const tData = await this.jsonp(
        `https://itunes.apple.com/lookup?id=${album.collectionId}&entity=song`,
      );
      this.tracks = tData.results.filter((x) => x.wrapperType === "track");
      this.qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(album.collectionViewUrl)}`;
      document.title = `${this.artistName} - ${this.albumTitle}`;
      this.status = "READY";
    },
    jsonp(url) {
      return new Promise((resolve) => {
        const cb = "jsonp_" + Math.random().toString(36).substr(2, 9);
        window[cb] = (data) => {
          delete window[cb];
          resolve(data);
        };
        const s = document.createElement("script");
        s.src = `${url}&callback=${cb}`;
        document.body.appendChild(s);
      });
    },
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
