/* Cleanova Studio - MP4 writer for H.264 video and AAC (or Opus) audio from WebCodecs.
   Writes a normal (not fragmented) MP4 with the index at the front ("fast start"), so the
   file shows its length, can be seeked, and plays in Gallery, WhatsApp, YouTube and Instagram.
   Developed by SMAA */
(function () {
  'use strict';
  const S = window.Studio = window.Studio || {};

  const u8 = (n) => new Uint8Array(n);
  function concat(parts) { let n = 0; parts.forEach(p => { n += p.length; }); const o = u8(n); let k = 0; parts.forEach(p => { o.set(p, k); k += p.length; }); return o; }
  function be(n, bytes) { const o = u8(bytes); for (let i = bytes - 1; i >= 0; i--) { o[i] = n & 255; n = Math.floor(n / 256); } return o; }
  const u32 = n => be(n >>> 0, 4), u16 = n => be(n & 0xffff, 2), u24 = n => be(n, 3), u64 = n => be(n, 8), u8b = n => Uint8Array.of(n & 255);
  const str = s => Uint8Array.from(s, c => c.charCodeAt(0));
  function box(type, ...parts) { const body = concat(parts.flat()); return concat([u32(body.length + 8), str(type), body]); }
  function fbox(type, ver, flags, ...parts) { return box(type, u8b(ver), u24(flags), ...parts); }
  const MATRIX = concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));

  /* run-length time-to-sample table */
  function stts(deltas) {
    const runs = []; deltas.forEach(d => { const r = runs[runs.length - 1]; if (r && r[1] === d) r[0]++; else runs.push([1, d]); });
    return fbox('stts', 0, 0, u32(runs.length), runs.map(r => concat([u32(r[0]), u32(r[1])])));
  }
  function descr(tag, body) { /* MPEG-4 descriptor with a 4-byte length (accepted everywhere) */
    const n = body.length; return concat([u8b(tag), Uint8Array.of(0x80 | ((n >> 21) & 127), 0x80 | ((n >> 14) & 127), 0x80 | ((n >> 7) & 127), n & 127), body]);
  }
  function esds(asc, bitrate) {
    const dsi = descr(5, asc);
    const dcd = descr(4, concat([u8b(0x40), u8b(0x15), u24(0), u32(bitrate), u32(bitrate), dsi]));
    const es = descr(3, concat([u16(2), u8b(0), dcd, descr(6, u8b(2))]));
    return fbox('esds', 0, 0, es);
  }
  function dOps(ch, sr, preSkip) { return box('dOps', u8b(0), u8b(ch), u16(preSkip), u32(sr), u16(0), u8b(0)); }

  class Muxer {
    /* v: { width, height, timescale }   a: { codec: 'aac'|'opus', sampleRate, channels, bitrate } or null */
    constructor(v, a) {
      this.v = Object.assign({ timescale: 30000 }, v); this.a = a || null;
      this.vs = []; this.as = []; this.data = []; this.parts = []; this.pend = 0; this.size = 0; this.avcC = null; this.asc = null;
    }
    /* chunk: EncodedVideoChunk, meta: its metadata */
    addVideo(chunk, meta) {
      if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.avcC) this.avcC = new Uint8Array(meta.decoderConfig.description.buffer ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset || 0, (meta.decoderConfig.description.byteOffset || 0) + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description);
      const b = u8(chunk.byteLength); chunk.copyTo(b);
      this.vs.push({ off: this.size, len: b.length, ts: chunk.timestamp, dur: chunk.duration || 0, key: chunk.type === 'key' });
      this._put(b);
    }
    addAudio(chunk, meta) {
      if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.asc) { const d = meta.decoderConfig.description; this.asc = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset || 0, (d.byteOffset || 0) + d.byteLength) : d); }
      const b = u8(chunk.byteLength); chunk.copyTo(b);
      this.as.push({ off: this.size, len: b.length, ts: chunk.timestamp, dur: chunk.duration || 0 });
      this._put(b);
    }
    /* every 8 MB the bytes move into a Blob, which the browser can keep on disk instead of in memory */
    _put(b) { this.data.push(b); this.size += b.length; this.pend += b.length; if (this.pend >= 8 * 1048576) this._spill(); }
    _spill() { if (this.data.length) { this.parts.push(new Blob(this.data)); this.data = []; this.pend = 0; } }
    _videoTrak(base, mvDur) {
      const v = this.v, ts = v.timescale, n = this.vs.length;
      if (!this.avcC) throw new Error('no avcC');
      const deltas = this.vs.map((s, i) => { const nx = this.vs[i + 1]; const d = nx ? nx.ts - s.ts : (s.dur || (this.vs[1] ? this.vs[1].ts - this.vs[0].ts : 33333)); return Math.max(1, Math.round(d * ts / 1e6)); });
      const mdDur = deltas.reduce((x, y) => x + y, 0);
      const avc1 = box('avc1', u8(6), u16(1), u16(0), u16(0), u8(12), u16(v.width), u16(v.height), u32(0x480000), u32(0x480000), u32(0), u16(1), u8(32), u16(0x18), u16(0xffff), box('avcC', this.avcC));
      const keys = []; this.vs.forEach((s, i) => { if (s.key) keys.push(i + 1); });
      const stbl = box('stbl',
        fbox('stsd', 0, 0, u32(1), avc1),
        stts(deltas),
        fbox('stss', 0, 0, u32(keys.length), keys.map(u32)),
        fbox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
        fbox('stsz', 0, 0, u32(0), u32(n), this.vs.map(s => u32(s.len))),
        this._chunkOffsets(this.vs, base));
      const minf = box('minf', fbox('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)), box('dinf', fbox('dref', 0, 0, u32(1), fbox('url ', 0, 1))), stbl);
      const mdia = box('mdia', fbox('mdhd', 0, 0, u32(0), u32(0), u32(ts), u32(mdDur), u16(0x55c4), u16(0)), fbox('hdlr', 0, 0, u32(0), str('vide'), u8(12), str('VideoHandler'), u8(1)), minf);
      const tkhd = fbox('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(mvDur), u8(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(v.width * 65536), u32(v.height * 65536));
      return box('trak', tkhd, mdia);
    }
    _audioTrak(base, mvDur) {
      const a = this.a, sr = a.sampleRate, n = this.as.length;
      const deltas = this.as.map((s, i) => { const nx = this.as[i + 1]; const d = s.dur || (nx ? nx.ts - s.ts : 1024 * 1e6 / sr); return Math.max(1, Math.round(d * sr / 1e6)); });
      const mdDur = deltas.reduce((x, y) => x + y, 0);
      let entry;
      if (a.codec === 'opus') entry = box('Opus', u8(6), u16(1), u8(8), u16(a.channels), u16(16), u16(0), u16(0), u32(48000 * 65536), dOps(a.channels, sr, 312));
      else {
        let asc = this.asc;
        if (!asc || !asc.length) { const idx = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000].indexOf(sr); asc = Uint8Array.of((2 << 3) | (idx >> 1), ((idx & 1) << 7) | (a.channels << 3)); }
        entry = box('mp4a', u8(6), u16(1), u8(8), u16(a.channels), u16(16), u16(0), u16(0), u32(sr * 65536), esds(asc, a.bitrate || 128000));
      }
      const stbl = box('stbl',
        fbox('stsd', 0, 0, u32(1), entry),
        stts(deltas),
        fbox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
        fbox('stsz', 0, 0, u32(0), u32(n), this.as.map(s => u32(s.len))),
        this._chunkOffsets(this.as, base));
      const minf = box('minf', fbox('smhd', 0, 0, u16(0), u16(0)), box('dinf', fbox('dref', 0, 0, u32(1), fbox('url ', 0, 1))), stbl);
      const mdia = box('mdia', fbox('mdhd', 0, 0, u32(0), u32(0), u32(sr), u32(mdDur), u16(0x55c4), u16(0)), fbox('hdlr', 0, 0, u32(0), str('soun'), u8(12), str('SoundHandler'), u8(1)), minf);
      const tkhd = fbox('tkhd', 0, 3, u32(0), u32(0), u32(2), u32(0), u32(mvDur), u8(8), u16(0), u16(1), u16(0x100), u16(0), MATRIX, u32(0), u32(0));
      return box('trak', tkhd, mdia);
    }
    _chunkOffsets(list, base) {
      const big = base + this.size > 0xffffffff;
      return big ? fbox('co64', 0, 0, u32(list.length), list.map(s => u64(base + s.off))) : fbox('stco', 0, 0, u32(list.length), list.map(s => u32(base + s.off)));
    }
    _moov(base) {
      const vEnd = this.vs.length ? (this.vs[this.vs.length - 1].ts + (this.vs[this.vs.length - 1].dur || 0)) : 0;
      const aEnd = this.as.length ? (this.as[this.as.length - 1].ts + (this.as[this.as.length - 1].dur || 0)) : 0;
      const mvDur = Math.round(Math.max(vEnd, aEnd) / 1000); /* movie timescale 1000 */
      const traks = [this._videoTrak(base, mvDur)]; if (this.a && this.as.length) traks.push(this._audioTrak(base, mvDur));
      const mvhd = fbox('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(mvDur), u32(0x10000), u16(0x100), u8(10), MATRIX, u8(24), u32(traks.length + 1));
      return box('moov', mvhd, traks);
    }
    /* returns a Blob: ftyp, moov, mdat */
    finish() {
      const ftyp = box('ftyp', str('isom'), u32(0x200), str('isom'), str('iso2'), str('avc1'), str('mp41'));
      const big = this.size + 16 > 0xffffffff;
      const mdatHead = big ? concat([u32(1), str('mdat'), u64(this.size + 16)]) : concat([u32(this.size + 8), str('mdat')]);
      /* moov size does not depend on the offsets' values, only on their width, so build it twice */
      let moov = this._moov(0); const base = ftyp.length + moov.length + mdatHead.length; moov = this._moov(base);
      this._spill();
      return new Blob([ftyp, moov, mdatHead].concat(this.parts), { type: 'video/mp4' });
    }
  }
  S.Mp4Muxer = Muxer;
})();
