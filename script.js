function cdApp() {
  return {
    query: "",
    filterQuery: "",
    status: "READY",
    results: [],
    allSearchResults: [],
    filteredPool: [],
    renderedCount: 0,
    BATCH_SIZE: 20,
    showResults: false,
    fuse: null,

    albumId: "0000000",
    albumTitle: "ALBUM TITLE",
    artistName: "ARTIST NAME",
    year: "2026",
    label: "Label",
    artUrl: "",
    tracks: [],
    spineText: "",

    qrUrl: "",
    qrLoading: false,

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
      const A4_WIDTH_PX = 1123;
      const wrapper = document.getElementById("preview-wrapper");
      const wrapperWidth = wrapper
        ? wrapper.clientWidth - 40
        : window.innerWidth;
      this.scale = Math.min(wrapperWidth / A4_WIDTH_PX, 1);
    },

    async searchAlbum() {
      if (!this.query) return;
      this.status = "SEARCHING...";
      this.filterQuery = "";

      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(this.query)}&entity=album&attribute=artistTerm&limit=200`;
        const data = await this.jsonp(url);
        this.allSearchResults = data.results.length
          ? data.results
          : (
              await this.jsonp(
                `https://itunes.apple.com/search?term=${encodeURIComponent(this.query)}&entity=album&limit=200`,
              )
            ).results;

        if (this.allSearchResults.length === 0) {
          this.status = "NOT FOUND";
          return;
        }

        this.fuse = new Fuse(this.allSearchResults, {
          keys: ["collectionName", "artistName"],
          threshold: 0.3,
        });
        this.applyFilter();
        this.showResults = true;
        this.status = `LOADED ${this.allSearchResults.length} RELEASES`;
      } catch (e) {
        this.status = "ERROR";
      }
    },

    applyFilter() {
      this.results = [];
      this.renderedCount = 0;
      this.filteredPool = !this.filterQuery
        ? this.allSearchResults
        : this.fuse.search(this.filterQuery).map((r) => r.item);
      this.renderNextBatch();
    },

    renderNextBatch() {
      const next = this.filteredPool.slice(
        this.renderedCount,
        this.renderedCount + this.BATCH_SIZE,
      );
      this.results.push(...next);
      this.renderedCount += next.length;
    },

    handleScroll(el) {
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 50)
        this.renderNextBatch();
    },

    async selectAlbum(album) {
      this.showResults = false;
      this.status = "FETCHING DATA...";
      this.albumId = album.collectionId.toString();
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

      this.fetchSpotifyAndGenerateQR(album.collectionViewUrl);

      this.status = "READY";
      document.title = `${this.artistName} - ${this.albumTitle}`;
    },

    async fetchSpotifyAndGenerateQR(itunesUrl) {
      this.qrLoading = true;
      this.qrUrl = "";
      try {
        const PROXY = "https://corsproxy.io/?";
        const API = `https://api.song.link/v1-alpha.1/links?url=${encodeURIComponent(itunesUrl)}&userCountry=US`;

        const res = await fetch(PROXY + encodeURIComponent(API));
        const data = await res.json();

        let streamUrl =
          data.linksByPlatform && data.linksByPlatform.spotify
            ? data.linksByPlatform.spotify.url
            : itunesUrl;

        this.qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(streamUrl)}&bgcolor=ffffff&color=000000&margin=10`;
      } catch (e) {
        console.warn("Auto-link failed.", e);
      } finally {
        this.qrLoading = false;
      }
    },

    jsonp(url) {
      return new Promise((resolve) => {
        const cb = "jsonp_cb_" + Math.round(100000 * Math.random());
        window[cb] = (d) => {
          delete window[cb];
          document.body.removeChild(s);
          resolve(d);
        };
        const s = document.createElement("script");
        s.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "callback=" + cb;
        document.body.appendChild(s);
      });
    },

    formatTime(ms) {
      const m = Math.floor(ms / 60000);
      const s = ((ms % 60000) / 1000).toFixed(0);
      return `${m}:${s.padStart(2, "0")}`;
    },

    get currentFonts() {
      const fonts = {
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
      return fonts[this.config.font];
    },

    get textColor() {
      if (this.config.bgMode === "blur") return "white";
      const hex = this.config.accentColor.replace("#", "");
      const r = parseInt(hex.substr(0, 2), 16),
        g = parseInt(hex.substr(2, 2), 16),
        b = parseInt(hex.substr(4, 2), 16);
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      return yiq >= 128 ? "black" : "white";
    },

    get borderColor() {
      return this.textColor === "black"
        ? "rgba(0,0,0,0.1)"
        : "rgba(255,255,255,0.2)";
    },
  };
}
