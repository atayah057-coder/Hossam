window.NetworkAdapter = {
  mode: "local",
  connect() {
    console.log("Network ready in mode:", this.mode);
  },
  sendMove(x, y) {
    // بالمرحلة 5 بنربط هذا الجزء بـ Supabase Realtime
  },
  sendChat(text) {
    // بالمرحلة 5 بنربط الشات بـ Supabase Realtime
    return {
      sender: window.GAME_CONFIG.player.name,
      text: text.trim()
    };
  }
};
