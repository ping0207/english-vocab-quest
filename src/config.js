// 遊戲外部串接設定檔（僅存放公開之 GAS Web App /exec 端點，不含任何私密金鑰或試算表 ID）

window.GAME_CONFIG = {
  gasWebAppUrl:
    "https://script.google.com/macros/s/AKfycbyTQipZkNdnNnd4BxPqKKxKT-ool9MqIHS6x6_8NX-YosAU4VGmNK_5CGV0wlzOgDS_/exec",
  enableCloudSync: true,
  requestTimeoutMs: 8000,
  maxPendingQueue: 30
};
