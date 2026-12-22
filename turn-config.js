// 연결 중계(TURN) 서버 설정.
// 휴대폰 데이터, 일부 공유기, 회사·학교 망에서는 이 서버 없이 직접 연결이 안 될 수 있습니다.
// metered.ca 에서 무료 계정(카드 등록 없음)을 만들고, 대시보드에 나오는 값을 아래에 붙여 넣으세요.
// 비워 두면(빈 목록) 중계 서버 없이 동작합니다.
window.DOSECHO_TURN = [
    // {
    //     urls: [
    //         "turn:global.relay.metered.ca:80",
    //         "turn:global.relay.metered.ca:80?transport=tcp",
    //         "turn:global.relay.metered.ca:443",
    //         "turns:global.relay.metered.ca:443?transport=tcp"
    //     ],
    //     username: "여기에 username",
    //     credential: "여기에 credential"
    // }
    {
        urls: "stun:stun.relay.metered.ca:80",
    },
    {
        urls: "turn:global.relay.metered.ca:80",
        username: "363b4d577733914a1a836c1d",
        credential: "IEyoqubj1RBH80Um",
    },
    {
        urls: "turn:global.relay.metered.ca:80?transport=tcp",
        username: "363b4d577733914a1a836c1d",
        credential: "IEyoqubj1RBH80Um",
    },
    {
        urls: "turn:global.relay.metered.ca:443",
        username: "363b4d577733914a1a836c1d",
        credential: "IEyoqubj1RBH80Um",
    },
    {
        urls: "turns:global.relay.metered.ca:443?transport=tcp",
        username: "363b4d577733914a1a836c1d",
        credential: "IEyoqubj1RBH80Um",
    },
];
