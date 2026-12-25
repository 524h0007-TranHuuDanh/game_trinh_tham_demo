// Kịch bản màu của phố: trời đổi theo mạch truyện, càng về sau càng nặng. Mục cuối cùng có mốc "after" đã qua sẽ được dùng.
const look = (skyTop, skyBottom, ambient, key, fog, cloudLight, cloudDark, clouds, o = {}) => ({ skyTop, skyBottom, ambient, key, fog, cloudLight, cloudDark, clouds, city: 0.7, stars: 0, rain: 0, orb: [0, 0, 0, 0], ...o });
module.exports = {
  weather: [
    { name: 'chiều vàng', look: look('#4a68a8', '#ffc08a', '#c0a8a8', '#ffd9a0', '#d8a890', '#fff0d0', '#b87c92', 0.8, { orb: [0.75, 0.06, 0.035, 0.9], orbColor: '#ffe0a0', density: 0.008 }) },
    { name: 'chạng vạng sau bữa nhậu', after: 'nhau', look: look('#2c3a78', '#e08a78', '#9a8cae', '#ffb48a', '#8a6684', '#f0b0a0', '#6a5088', 0.7, { stars: 0.5 }) },
    { name: 'trưa trắng, trời cao mà ngột', after: 'dieu_tra', look: look('#6a9ac8', '#dfe6e0', '#c4c4c8', '#fff2d8', '#c4ccd0', '#ffffff', '#a8b8cc', 0.85, { density: 0.007 }) },
    { name: 'nắng gắt trước mưa', after: 'xong_vy', look: look('#5a7a94', '#d8c8a4', '#aca8a4', '#f0d8a8', '#b0a898', '#e8dcc4', '#76808c', 1, { density: 0.012 }) },
    { name: 'mây chì', after: 'xong_hau', look: look('#3c4a58', '#8a8f90', '#8c9098', '#c0c0b8', '#7a8084', '#a0a6a8', '#4a525c', 1, { density: 0.018, power: 0.6 }) },
    { name: 'mưa lất phất', after: 'xong_thao', look: look('#343e4c', '#707a80', '#7a828e', '#a0a8ac', '#646e76', '#808a90', '#3c444e', 1, { density: 0.024, power: 0.5, rain: 0.35 }) },
    { name: 'đêm mưa, đèn vàng', after: 'xong_duc', look: look('#121830', '#38405c', '#7a80a0', '#a8a4bc', '#303650', '#4a5270', '#1d2236', 1, { density: 0.026, power: 0.55, rain: 0.7, city: 1 }) },
    { name: 'đêm tạnh, không một ngôi sao', after: 'xong_ngankeo', look: look('#0a0d1a', '#262840', '#62647e', '#8a8aa8', '#20223a', '#2c2e48', '#12121e', 0.8, { density: 0.036, power: 0.45, city: 0.5 }) },
    { name: 'mờ sáng', after: 'xong_dung', look: look('#6a7a94', '#e0c8b8', '#a8a6b0', '#ffe4c4', '#b8aeb0', '#f4e4d8', '#8a8a9c', 0.45, { density: 0.02, power: 0.7 }) },
    { name: 'mặt trời lên', after: 'het', look: look('#5f92cc', '#ffd2a0', '#d0bcb4', '#ffe0b0', '#e4c0a4', '#fff6e4', '#e0a6a0', 0.6, { orb: [0.62, 0.1, 0.04, 1], orbColor: '#fff0c8', density: 0.006 }) },
  ],
  views: [
    { name: 'đường sau, máy chen giữa hai dãy nhà', box: [12.6, 24.5, -6, 251], distance: 6.6, lens: 58, pitch: 9, height: 1.7 },
    { name: 'trong hẻm', box: [5.2, 12.6, -6, 96], distance: 8, lens: 50, pitch: 16, height: 1.5 },
    { name: 'trong hẻm bên kia cầu', box: [5.2, 12.6, 144, 251], distance: 8, lens: 50, pitch: 16, height: 1.5 },
    { name: 'trên cầu: người nhỏ lại, trời choán hết khung', box: [-4, 4, 100, 140], distance: 17, lens: 34, pitch: 4, height: 3.4 },
  ],
};
