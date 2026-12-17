<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Language" content="en">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0">
  <title>CAP - Centralised Allotment Process</title>
  <meta name="description" content="Karnataka Examinations Authority - Option Entry Login">
  <meta name="author" content="Karnataka Examinations Authority">
  <meta name="theme-color" content="#1a3c6e">
  <link rel="icon" type="image/x-icon" href="../assets/images/favicon.ico">
  <link rel="stylesheet" nonce="6e8d2834749b44a59cb462abf9a95cb1" href="../assets/css/common.css">
  <link href="../assets/css/index.css" rel="stylesheet" nonce="6e8d2834749b44a59cb462abf9a95cb1">
</head>
<body>
  <noscript>
    <div class="no-script-overlay">
      <div class="no-script-box">
        <h2>JavaScript Required</h2>
        <p>This page requires JavaScript to function properly.</p>
        <p>Please enable JavaScript in your browser settings and reload the page.</p>
      </div>
    </div>
  </noscript>
  <div class="page-wrapper">
    <header class="kea-header" role="banner">
  <div class="kea-header-inner">
    <a href="../main/index.php" class="kea-logo-link" aria-label="CAP Home">
      <img src="../assets/images/kealogo.jpg" class="kea-logo-img" alt="CAP Logo" width="48" height="48"
        loading="eager">
    </a>
    <div class="kea-brand-text">
      <span class="kea-brand-title">ADMISSION TO UGCET / UGNEET &amp; OTHER PROFESSIONAL COURSES - 2026</span>
      <span class="kea-brand-sub">Centralised Allotment Process</span>
    </div>
          </div>
  </header>    <div class="center-content">
      <div class="center-page">
        <div class="login-container">
          <div class="login-card-header">
            <h2 class="login-title">Option Entry Login</h2>
            <p class="login-subtitle">Karnataka Examinations Authority</p>
          </div>
          <div class="login-card-body">
            <div class="steps mb-3">
              <div class="step active">
                <div class="step-number">1</div>
                <span class="step-label">Login</span>
              </div>
              <div class="step">
                <div class="step-number">2</div>
                <span class="step-label">Verify OTP</span>
              </div>
              <div class="step">
                <div class="step-number">3</div>
                <span class="step-label">Face Verify</span>
              </div>
            </div>
            <p class="slip-note">QR Code, Application No &amp; CET No are on your verification slip.</p>
                            <div id="form-error" class="alert alert-danger d-none" role="alert"></div>
                        <div class="login-tab-bar mb-3">
              <button type="button" class="login-tab-btn active" id="login-qr" aria-pressed="true">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16">
                  <path
                    d="M0 .5A.5.5 0 0 1 .5 0h3a.5.5 0 0 1 0 1H1v2.5a.5.5 0 0 1-1 0v-3zm12 0a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-1 0V1h-2.5a.5.5 0 0 1-.5-.5zM.5 12a.5.5 0 0 1 .5.5V15h2.5a.5.5 0 0 1 0 1h-3a.5.5 0 0 1-.5-.5v-3a.5.5 0 0 1 .5-.5zm15 0a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1 0-1H15v-2.5a.5.5 0 0 1 .5-.5zM4 4h1v1H4V4z" />
                  <path d="M7 2H2v5h5V2zM3 3h3v3H3V3zm2 8H4v1h1v-1z" />
                  <path d="M7 9H2v5h5V9zm-4 1h3v3H3v-3zm8-6h1v1h-1V4z" />
                  <path
                    d="M9 2h5v5H9V2zm1 1v3h3V3h-3zM8 8v2h1v1H8v1h2v-2h1v2h1v-1h2v-1h-3V8H8zm2 2H9V9h1v1zm4 2h-1v1h-2v1h3v-2zm-4 2v-1H8v1h2z" />
                  <path d="M12 9h2V8h-2v1z" />
                </svg>
                Scan QR Code
              </button>
              <button type="button" class="login-tab-btn" id="login-cetno" aria-pressed="false">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16">
                  <path
                    d="M14 1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h12zM2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2H2z" />
                  <path d="M5 4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H5zm0 1h6v6H5V5z" />
                </svg>
                Enter CET No
              </button>
            </div>
            <form method="POST" action="" id="qrForm" novalidate>
              <input type="hidden" name="qrData" id="qrData">
              <input type="hidden" name="csrf_token" value="e85aee18e5549c7f98d65c698d7b9114a453fcfd845214e3c3ab58e0077d6b59">
              <div id="panel-qr" class="login-panel active">
                <div class="qr-scanner-wrap">
                  <div class="qr-viewfinder">
                    <video id="video" autoplay playsinline></video>
                    <div class="qr-corner qr-corner--tl"></div>
                    <div class="qr-corner qr-corner--tr"></div>
                    <div class="qr-corner qr-corner--bl"></div>
                    <div class="qr-corner qr-corner--br"></div>
                  </div>
                  <p class="qr-hint">Point the camera at the QR code on your verification slip</p>
                  <div class="qr-btn-row">
                    <button id="start-scan" class="btn custom-btn" type="button">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor"
                        viewBox="0 0 16 16">
                        <path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" />
                        <path
                          d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
                      </svg>
                      Start Scan
                    </button>
                    <button id="stop-scan" class="btn btn-outline-secondary" type="button" disabled>
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor"
                        viewBox="0 0 16 16">
                        <path
                          d="M5 3.5h6A1.5 1.5 0 0 1 12.5 5v6a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 11V5A1.5 1.5 0 0 1 5 3.5z" />
                      </svg>
                      Stop
                    </button>
                  </div>
                </div>
                                    <div class="channel-block mt-3">
                      <span class="channel-label-heading">Receive OTP via</span>
                      <div class="otp-channel-group">
                                                    <label class="otp-channel-option active">
                              <input type="radio" name="otp_channel" value="sms" checked>
                              <span class="otp-channel-label">&#128241; SMS</span>
                            </label>
                                                                            <label class="otp-channel-option ">
                              <input type="radio" name="otp_channel" value="whatsapp" >
                              <span class="otp-channel-label">&#128172; WhatsApp</span>
                            </label>
                                                                            <label
                              class="otp-channel-option ">
                              <input type="radio" name="otp_channel" value="email" >
                              <span class="otp-channel-label">&#9993;&#65039; Email</span>
                            </label>
                                              </div>
                    </div>
                              </div>
              <div id="panel-cetno" class="login-panel">
                <div class="mb-3 text-start">
                  <label for="applno" class="field-label">Application No</label>
                  <input type="text" inputmode="numeric" pattern="\d{6,20}" class="form-control" name="applno"
                    id="applno" autocomplete="off" placeholder="Enter your Application No" maxlength="20">
                </div>
                <input type="hidden" name="captcha_nonce" value="ef7f65dc70ab019160d3393e358b7a9d">
                <div class="mb-3 text-start">
                  <label for="cetno" class="field-label">Option Entry CET No</label>
                  <input type="text" class="form-control" name="cetno" id="cetno" autocomplete="off"
                    placeholder="Enter your CET No" maxlength="5">
                </div>
                                    <div class="channel-block mb-3">
                      <span class="channel-label-heading">Receive OTP via</span>
                      <div class="otp-channel-group">
                                                    <label class="otp-channel-option active">
                              <input type="radio" name="otp_channel" value="sms" checked>
                              <span class="otp-channel-label">&#128241; SMS</span>
                            </label>
                                                                            <label class="otp-channel-option ">
                              <input type="radio" name="otp_channel" value="whatsapp" >
                              <span class="otp-channel-label">&#128172; WhatsApp</span>
                            </label>
                                                                            <label
                              class="otp-channel-option ">
                              <input type="radio" name="otp_channel" value="email" >
                              <span class="otp-channel-label">&#9993;&#65039; Email</span>
                            </label>
                                              </div>
                    </div>
                                <div class="mb-3 text-start">
                  <label for="captcha" class="field-label">Captcha</label>
                  <div class="captcha-row">
                    <img src="captcha.php" alt="CAPTCHA" id="captchaImage" class="captcha-img">
                    <button type="button" id="refreshCaptchaBtn" class="captcha-refresh-btn" title="Refresh CAPTCHA"
                      aria-label="Refresh CAPTCHA">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor"
                        viewBox="0 0 16 16">
                        <path fill-rule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2v1z" />
                        <path
                          d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466z" />
                      </svg>
                    </button>
                  </div>
                  <input type="text" class="form-control mt-2" name="captcha" id="captcha" autocomplete="off"
                    placeholder="Enter the characters shown above">
                </div>
                <button type="button" id="send-otp" class="btn custom-btn w-100 mb-2">Send OTP</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
    <footer class="kea-footer" role="contentinfo">
  <div class="kea-footer-inner">
    <div class="kea-footer-bottom">
      <div class="kea-footer-logos">
        <a href="https://cetonline.karnataka.gov.in/kea/" target="_blank" rel="noopener noreferrer"
          aria-label="Karnataka Examinations Authority website" class="kea-footer-logo-link">
          <img src="../assets/images/Logo_Karnataka.png" alt="KEA Logo" class="kea-footer-logo"
            loading="lazy" width="48" height="48">
        </a>
      </div>
      <div class="kea-footer-info">
        <p class="kea-footer-credit">
          <strong>Karnataka Examinations Authority</strong>
        </p>
        <p class="kea-footer-contact">
          Tel: 080-23460460, 23564583 &nbsp;&bull;&nbsp;
          <a href="https://cetonline.karnataka.gov.in/kea/" target="_blank" rel="noopener noreferrer"
            class="kea-footer-link">cetonline.karnataka.gov.in</a>
          &nbsp;&bull;&nbsp; v1.5.12        </p>
        <p class="kea-footer-tech">
          Designed &amp; Developed with technical support of NIC, Karnataka State Unit, Bangalore
          &nbsp;&bull;&nbsp; Network &amp; State Data Centre Services by Centre for e-Governance, Govt. of Karnataka
        </p>
      </div>
      <div class="kea-footer-logos">
        <a href="https://www.nic.in/" target="_blank" rel="noopener noreferrer"
          aria-label="National Informatics Centre website" class="kea-footer-logo-link">
          <img src="../assets/images/nic_logo_new.png" alt="NIC Logo" class="kea-footer-logo" loading="lazy" width="64"
            height="48">
        </a>
      </div>
    </div>
  </div>
</footer>  </div>
  <script defer nonce="6e8d2834749b44a59cb462abf9a95cb1" src="../assets/javascript/jsQR.js"></script>
  <script defer nonce="6e8d2834749b44a59cb462abf9a95cb1" src="../assets/javascript/jquery.min.js"></script>
  <script defer nonce="6e8d2834749b44a59cb462abf9a95cb1" src="../assets/javascript/index.js"></script>
  <script defer nonce="6e8d2834749b44a59cb462abf9a95cb1" src="../assets/javascript/guard.js"></script>
</body>
</html>