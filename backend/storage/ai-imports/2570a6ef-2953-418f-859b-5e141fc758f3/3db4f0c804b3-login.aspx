

<!DOCTYPE html>
<html lang="en">

<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-FFBNKRV5HG"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-FFBNKRV5HG');
</script>
    <!-- Required meta tags -->
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
    <title>KEA Common Online Application 2026</title>

    <!-- base:css -->
    <link rel="stylesheet" href="../assets/Login/css/materialdesignicons.min.css">
    <link rel="stylesheet" href="../assets/Login/css/vendor.bundle.base.css">
    <!-- endinject -->

    <!-- Bootstrap 5 CSS -->
    
    <link href="../assets/bootstrap/css/bootstrap.min.css" rel="stylesheet" />

    <!-- Bootstrap Icons -->
   
    <link href="../assets/bootstrap/css/bootstrap-icons.css" rel="stylesheet" />

    <!-- Font Awesome -->
    
    <link href="../assets/bootstrap/css/all.min.css" rel="stylesheet" />
    <link href="../assets/bootstrap/css/theme.css" rel="stylesheet" />
    

    <!-- plugin css for this page -->
    <!-- End plugin css for this page -->
    <!-- inject:css -->
    <link rel="stylesheet" href="../assets/Login/css/style.css">
    <link rel="stylesheet" type="text/css" href="../assets/css/otp.css" />
    <!-- endinject -->
    <link rel="shortcut icon" href="../../images/favicon.png" />
    <script src="../assets/js/sha256.js" type="text/javascript" onerror="window.location.replace('https://cetonline.karnataka.gov.in/OnlineApp2026/forms/Login.aspx');"></script>

    <script type="text/javascript" lang="javascript">
        function EncryptPassword(str) {
            if (document.getElementById('txtuname').value == '') {
                document.getElementById('txtpwd').value = ''
                document.getElementById('txtuname').focus();
                return false;
            }
            if (document.getElementById('txtpwd').value == '') {
                document.getElementById('txtpwd').value = ''
                document.getElementById('txtpwd').focus();
                return false;
            }
            if (document.getElementById('txtpwd').value != "") {
                var encypt = document.getElementById('txtpwd').value;
                var passencrpt = str + sha256(encypt);
                // console.log(sha256(encypt));
                document.getElementById('txtpwd').value = passencrpt;
            }
            return true;
        }
    </script>

    <script src="../assets/js/webcam.min.js"></script>
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>

    
    <link href="../assets/bootstrap/css/login.css" rel="stylesheet" />
    

    <script type="text/javascript" language="javascript">
        function DisableBackButton() {
            window.history.forward()
        }
        DisableBackButton();
        window.onload = DisableBackButton;
        window.onpageshow = function (evt) { if (evt.persisted) DisableBackButton() }
        window.onunload = function () { void (0) }
    </script>
</head>

<body oncopy="return false" oncut="return false" onpaste="return false">

    <!-- Add this HTML after the opening <body> tag -->
<!-- Karnataka Government Header with Theme Switcher -->


<!-- Add padding to main content to account for fixed header -->


      <!-- Header User Control -->
  

<div class="container-fluid py-2 theme-gradient-bg" style="position: fixed; top: 0; width: 100%; z-index: 1050;">
    <div class="row align-items-center">
        <div class="col-auto">
            <img src="../assets/images/Karnataka-Logo.png" alt="Karnataka Logo"
                class="img-fluid"
                style="max-height: 50px;">
        </div>

        <!-- Title Kannada + English -->
        <div class="col text-center">
            <span class="fw-bold text-white">ಕರ್ನಾಟಕ ಪರೀಕ್ಷಾ ಪ್ರಾಧಿಕಾರ</span> <br />
            <span class="fw-bold text-white">Karnataka Examinations Authority</span>
        </div>

        <div class="col-auto">
            <img src="../assets/images/kealogo.png" alt="KEA Logo"
                class="img-fluid"
                style="max-height: 50px;">
        </div>

        <!-- Theme Switcher - Now inside header row -->
        <div class="col-auto">
            <div class="theme-switcher-container">
                <button class="theme-toggle-btn" id="themeToggle">
                    <i class="fas fa-palette me-1"></i><span class="d-none d-sm-inline">Change Theme</span>
                </button>
                <div class="theme-colors" id="themeColors">
                    <div class="color-option" data-theme="default" title="Default Theme"></div>
                    <div class="color-option" data-theme="blue" title="Blue Theme"></div>
                    <div class="color-option" data-theme="green" title="Green Theme"></div>
                    <div class="color-option" data-theme="red" title="Red Theme"></div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Add padding to main content to account for fixed header -->
<div style="padding-top: 40px;"></div>
    <div style="padding-top: 20px;"></div>

        
    <div class="container-scroller">
        <div class="container-fluid page-body-wrapper full-page-wrapper p-0">
            <div class="content-wrapper d-flex align-items-stretch auth m-0">
                <div class="row flex-grow w-100 m-0">
                    <form method="post" action="./login.aspx" id="form1" class="w-100 d-flex flex-wrap p-0">
<input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="/wEPDwUJLTU1Njg5NjU5D2QWAgIBD2QWAgIDD2QWBAIDDw9kFgIeCG9uY2hhbmdlBSRyZXR1cm4gRW5jcnlwdFBhc3N3b3JkKCc0ODg3MzU0NjknKTtkAgsPDxYCHghJbWFnZVVybAUnR2VuZXJhdGVDYXB0Y2hhLmFzcHg/NjM5MzMxMjQwNTc0NDQ3NDY0ZGQYAQUeX19Db250cm9sc1JlcXVpcmVQb3N0QmFja0tleV9fFgEFDEltYWdlQnV0dG9uMcsZBYSlr6355yYRXebwb2DixrLRmhV8fqEhUqnvvK4z" />


<script src="/Onlineapp2026/ScriptResource.axd?d=O7DeHGUDLWwn-AWTQh6Xr-Y3oj41deJ7k1P-V8Yo253j835neRwXX2KcXxvQzoGwrUUWiSnCtMOwFFMcIE9diV7Ckz7jia_BktRCLhNQ4xF9TmseXJeTuS2btLqO9_PjfbqYNRulTQuEq_SkNzRn6W9YPYq50BF0K5UFEW-8JD01&amp;t=5c0e0825" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=40QqeY6FifqBnZP9a17bnjx_cc-xVeHxj21oAWhobSB08nWRVqwDo08til1cItZsK4dHiQ5swUhPR1aaPBQgdase4z43fJdGsy43jSEDXZv4sTxwkZCNMIqiasQ9d5jGB6x8RcRM7Kah-hOdCexWv2GR429zstlhiT0Q7hgk1I41&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=ar4-26rJQYXIJ-6ofw3rovUqDGunJE-ru0fHIz7n_BnL_1o-1mt0MwmCHNxEIgoDF4NLjjlW94A-taMsuUZF2wx26Nv_5Nd_2SZm_ExNAb75V33gDfYhWpKeso8nP3IFLvsho2sUDohhr5wvvsjQ-BiM9GygwqY_PLZMKT06P9c1&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=QqtwyCma4pH0O7LaIwpPj5KC9srw5E86V6SNJ_Shrzw43ZHedctSDG0TLZ3JdUYV95q31maG0PxRjZIDit-QkDMLzdENCHa3P53GgS73-7nK5EV0f2Tf94RHYA_cMeR5ha_vyXCEtZX71rJMNbESa7bUvClzXzznTAN2e3vrTcw1k_9PhfIH5csNYhIYGGJT0&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=34fw-HK1Gu7L7bpYHu7BEX0kFMZsQmNJj30-2sF--W9N-1Xat-zlA1kykX8_4UlBNQ3bfOuV8AoBYn8_69VO6qY0CPvz8hLq-lTF9hTbZyXxZB2FZkQBPRwND3jJsRkiWxPzc5NiezjUKSLiJXWuVwmzgLRg6H5N6rz6adI-rNk1&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=8nRUJbJCu-BY_j4-SN06Ml1G0uPRSguS9s-ZxvszyTbaoOBI1T7dNV0HDYkkkgXBYJJutsZMsIpXSVSEX3IW8DZQdjwuPbnf20va5wkCUQOjPadfSbEr49ZND39Qwvylf_D0s0zS8sXR0go_6_HqQiVTooZeg4I0cgPN0BjRM6tLj_02EMtCQ67n-zOWC_iq0&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=RtvyMdA8EcNOgBK5VR0t8HrkXe3U7JJWCi7RJwmRKLO6tK2ZS3H5BQuej9ZW69aA6IAdDqcGakgWhqAEGxbamQ3HgLKbfj65ockoEBuT3j8FTlKg2BBY2T4nViZ1k9G8Qxsu803aQD8ksGzEPjpfWlqPSdRQGZ4co714wTsDl3g1&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=mSQ4au4a0tWIXHq2IFmSgb3pynsanOTaNSupUYjKPtW-DcbkeD5-cY25g1KsFmWnjBd6o9jAxp5t3j-yNQHXZHdPBSu2RjYZ5Yn1vGHyQNm491wDfv1u928XCmCDIdqAczbf7so_RpV0ntWctkqVVdoQvjjUE4IgSaT6duhMmNMv7MJo1QGIMVWreBxpgdKR0&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=7h6gmIc3JpKZmgY3We1xAxJPgXtKO_W3-PjMYCx6pI9ouzh8_6hiQHw8VM6xd2yva8u2toDgxz3BZh-i_QOUbJn4XRxQ0T_25YUBKSambpBZCFs5cFVi6Po7lR7RyuI1Vkq8NkYyApYSseR5CrWInOh05r7YsfTcjOr-pBf6egZOhvrjdeufaAG-OTQH0tyo0&amp;t=4a887942" type="text/javascript"></script>
<script src="/Onlineapp2026/ScriptResource.axd?d=py0qrBFXi7OhQqKQOG82zDzmQQZIazN6K3iFBS8patrAzAb-XZ4n0QX-WA0TvNfslmjaCcNOa06zDKQybfZr2RIiGSNqI9YNywNjZ8G_u-tPHmmTaLGEthUJ-_eewm11Cnxow0W_3AYPFvu1gTUzBEPbYb9RZ75Bw3AjfIKj4sQ9av5XiNeOmrWjbfPfSMnw0&amp;t=4a887942" type="text/javascript"></script>
<input type="hidden" name="__VIEWSTATEGENERATOR" id="__VIEWSTATEGENERATOR" value="0E8CC5EC" />
<input type="hidden" name="__EVENTVALIDATION" id="__EVENTVALIDATION" value="/wEdABIXgrqH///qe7rqaDVJvLfF7ATayzSAKKfWGUr2Dqcb+WGcPOO2LAX9axRe6vMQj2F6zrkzVrbiOKE50xmx65ui0TqmiNlFJCAuuT1pPe+dJAAf3P9xWTm61C8smNp2fR3pkAKvHlFmeWUpJ6tT4i4qYhUNV0ISIOuUQI05J/jk5FdNB81XUpqR7xIAmXYZq5VxwayMQNFk7an6ZHxc3mChtreDH1fVb+gtTB5oabLIRy4GuCvcOiI2LTIdxGgVtrPhDLRvx6E7TmXMC/wijGTGhn+HZNDnhd/WQNNCF3x2V8oRaFO1g36DFw59z4al1Wubp/7xQVbwJob1P1QKXPzRuIkd4rKcIp74K02o2/jx2n6TenoLfLbpUw8TPasV1WqReNeR1eH5OUxvR/z0WGtmT0Uw7T0kcHhr1Avq6agqXQ==" />
                        

 

                        <!-- Left Column - Login Form -->
                        <div class="col-12 col-lg-6 d-flex align-items-center justify-content-center p-3 p-md-4 p-lg-5">
                            <div class="w-100">
                                <!-- Brand Logo Header -->
                                

                                <!-- Login Form -->
                                <div class="auth-form-transparent">
                                    <div class="login-header-background">
                                        <div class="head_title">
                                            <h2 class="login-title text-nowrap">Common Online Application UGNEET 2026</h2>
                                            <p class="login-subtitle">Secure login portal for UGNEET 2026 candidates</p>
                                        </div>
                                    </div>

                                    <div id="logindiv">
                                        <!-- Application Number -->
                                        <div class="form-group">
                                            <label for="txtuname">Enter Application Number</label>
                                            <div class="input-group">
                                                <div class="input-group-prepend">
                                                    <span class="input-group-text">
                                                        <i class="fas fa-user-graduate"></i>
                                                    </span>
                                                </div>
                                                <input name="txtuname" type="text" maxlength="15" id="txtuname" class="form-control form-control-lg" placeholder="Enter your application number" />
                                            </div>
                                        </div>

                                        <!-- Password -->
                                        <div class="form-group">
                                            <label for="txtpwd">Enter Password</label>
                                            <div class="input-group">
                                                <div class="input-group-prepend">
                                                    <span class="input-group-text">
                                                        <i class="fas fa-lock"></i>
                                                    </span>
                                                </div>
                                                <input name="txtpwd" type="password" id="txtpwd" class="form-control form-control-lg" placeholder="Enter your password" onchange="return EncryptPassword(&#39;488735469&#39;);" />
                                            </div>
                                        </div>

                                        <!-- Captcha -->
                                        <div class="form-group">
                                            <label for="txtcaptcha">Captcha Verification</label>
                                            <div class="input-group mb-3">
                                                <div class="input-group-prepend">
                                                    <span class="input-group-text">
                                                        <i class="fas fa-shield-alt"></i>
                                                    </span>
                                                </div>
                                                <input name="txtcaptcha" type="text" autocomplete="off" id="txtcaptcha" class="form-control form-control-lg" autocomplete="off" placeholder="Enter the captcha code" />
                                                <input type="hidden" name="hfmasterimage" id="hfmasterimage" />
                                                <input type="hidden" name="hfregno" id="hfregno" />
                                            </div>

                                            <div class="captcha-container d-flex align-items-center justify-content-between">
                                                <div class="d-flex align-items-center gap-3">
                                                    <img id="imgCaptcha" class="captcha-image" src="GenerateCaptcha.aspx?639331240574447464" />
                                                    <input type="image" name="ImageButton1" id="ImageButton1" title="Refresh Captcha" class="captcha-refresh-btn" src="../assets/images/refresh.png" />
                                                </div>
                                               
                                            </div>
                                        </div>

                                        <!-- Forgot Password -->
                                        <div class="d-flex justify-content-between align-items-center mb-4">
                                            <div class="form-check">
                                                
                                            </div>
                                            <a id="Hyperpassword" class="forgot-password-link" href="Forgotpassword.aspx">
                                                <i class="fas fa-key me-1"></i>Forgot Password?
                                            </a>
                                        </div>

                                        <!-- Login Buttons -->
                                        
                                        <div class="d-flex flex-column gap-3 mb-4">
                                            <div class="row">
                                                <div class="col mb-2">
                                                        <input type="submit" name="btnsave" value="Login using OTP/ ಲಾಗಿನ್" onclick="Confirm();" id="btnsave" class="btn btn-primary-gradient w-100 py-3" />
                                                </div>
                                                 <div class="col">
                                                     <input type="submit" name="btnphotologin" value="Login using Face Recognition/ ಲಾಗಿನ್" onclick="Confirm();" id="btnphotologin" class="btn btn-primary-gradient w-100 py-3" />
 </div>

                                            </div>
                                        

                                            
                                        </div>

                                        <!-- Register Button -->
                                        <div class="text-center mt-4 pt-3 border-top">
                                            <p class="text-muted mb-3">New to KEA Online Application?</p>
                                            <input type="submit" name="btnnew" value="ಹೊಸ ಬಳಕೆದಾರ - New User Register" id="btnnew" class="btn btn-success-gradient" />
                                        </div>
                                    </div>


                                    
                                     



                                    </div>

                                    

                                    <!-- Popup Controls -->
                                    


<span style="display: none">
    <a id="confirmpopup_lnkbtn_DummyLnkBtn" href="javascript:__doPostBack(&#39;confirmpopup$lnkbtn_DummyLnkBtn&#39;,&#39;&#39;)">LinkButton</a>
</span>



<div id="confirmpopup_pnlPopup" class="modalPopuparun" style="background-color:#2471A3;">
	
 <div class="header" style="background-color:#2471A3;">
         <div style="float:left;margin-left:70px;">
       <span id="confirmpopup_lbl_hdg"><b><font color="White"></font></b></span></div>
            <div style="float:right">
         <input type="submit" name="confirmpopup$btnclose" value="X" id="confirmpopup_btnclose" style="font-weight: 700" /></div>
    </div>    
    <div style="margin-top:25px; text-align:center;">
        <span id="confirmpopup_lbl_msg"><b><font color="White"></font></b></span>
       
        
        <br />
        <br />
        <input type="submit" name="confirmpopup$btnyes" value="Yes" id="confirmpopup_btnyes" class="yes" />
        <input type="submit" name="confirmpopup$btnno" value="No" id="confirmpopup_btnno" class="no" />
     </div>
     

    

</div>
                                    



<style>
 
 
    .modalBackgroundarun
    {
        background-color: Black;
        filter: alpha(opacity=60);
        opacity: 0.6;
    }
    .modalPopuparun
    {
        background-color: #958F8D;
        border: 3px solid #0DA9D0;
        border-radius: 12px;
        padding:0
    }
    .modalPopuparun .header
    {
        /*background-color: #2FBDF1;*/
        height: 30px;
        color: gray;
        line-height: 30px;
        text-align: center;
        font-weight: bold;
        border-top-left-radius: 6px;
        border-top-right-radius: 6px;
    }
    .modalPopuparun .body
    {
        min-height: 50px;
        line-height: 30px;
        text-align: center;
        font-weight: bold;
        background-color:#CDC8C7;
    }
    .modalPopuparun .footer
    {
        bottom:150px;
        padding: 6px;

    }
    .modalPopuparun .yes, .modalPopuparun .no
    {
        height: 23px;
        width:60px; 
        color: White;
        line-height: 23px;
        text-align: center;
        font-weight: bold;
        cursor: pointer;
        border-radius: 4px;
    }
    .modalPopuparun .yes
    {
        background-color: #2FBDF1;
        border: 1px solid #0DA9D0;
    }
    .modalPopuparun .no
    {
        background-color: #9F9F9F;
        border: 1px solid #5C5C5C;
        
    }
</style>
 

    
<span style="display: none">
    <a id="ModalPopUp_lnkbtn_DummyLnkBtn" href="javascript:__doPostBack(&#39;ModalPopUp$lnkbtn_DummyLnkBtn&#39;,&#39;&#39;)">LinkButton</a>
</span>


<div id="ModalPopUp_pnlPopup" class="modalPopuparun">
	
 <div class="header" style="background-color:#2471A3;">
         <div style="float:left;margin-left:70px;">
       <span id="ModalPopUp_lbl_hdg"><b><font color="White"></font></b></span></div>
            <div style="float:right">
         <input type="submit" name="ModalPopUp$btnclose" value="X" id="ModalPopUp_btnclose" style="font-weight: 700" /></div>
    </div>    
    <div style="margin-top:25px; text-align:center;">
        <span id="ModalPopUp_lbl_msg"><b><font color="White"></font></b></span>
       
     </div>
    <div class="footer" align="center">
          
    </div>

    

</div>
                                    <input type="hidden" name="hfcandapplno" id="hfcandapplno" />
                                    <label id="txt_regno" style="display: none;"></label>
                                </div>
                            </div>
                       

                        <!-- Right Column - RightPanel User Control -->
                        <div class="col-12 col-lg-6 login-right-panel-container">
                            <div class="right-panel-scrollable h-100">
                                

<!-- Theme CSS with CSS Variables -->
<style type="text/css">
    .right-panel-container {
        background-color: var(--theme-surface);
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        height: 100%;
        min-height: 100vh;
        color: var(--theme-text-primary);
    }

    /* Portal Section */
    .portal-dark-section {
        background: none;
        border: 2px solid var(--theme-border);
        border-radius: 16px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.05);
    }

    .portal-header-background {
        background: var(--theme-gradient);
        border-radius: 12px 12px 0 0;
        padding: 20px;
        margin: -20px -20px 20px -20px;
    }

    .portal-title-icon {
        font-size: 2.5rem;
        color: var(--theme-surface);
    }

    .portal-title-text {
        position: relative;
        color: var(--theme-surface);
    }

    .portal-title-text:after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        width: 170px;
        height: 4px;
        background: rgba(255, 255, 255, 0.7);
        border-radius: 2px;
    }

    /* Feature Items */
    .feature-icon {
        background: var(--theme-gradient);
        border: 2px solid var(--theme-primary-light);
        border-radius: 12px;
        flex-shrink: 0;
        transition: all 0.3s ease;
        width: 48px;
        height: 48px;
    }

    .feature-text {
        color: var(--theme-text-primary);
        min-height: 3em;
        display: flex;
        align-items: center;
    }

    .feature-icon:hover {
        background: linear-gradient(90deg, var(--theme-primary-dark) 0%, var(--theme-primary) 75%);
        border-color: var(--theme-primary);
        transform: translateY(-2px);
        box-shadow: 0 4px 8px var(--theme-shadow);
    }

    /* Transparent Card */
    .transparent-card {
        background: transparent;
        border: 1px solid var(--theme-border);
        border-radius: 12px;
        color: var(--theme-text-primary);
        transition: all 0.3s ease;
    }

    .transparent-card:hover {
        background: var(--theme-primary-light);
        border-color: var(--theme-border);
    }

    .card-title-main {
        color: var(--theme-primary-dark);
    }

    .date-row {
        border-bottom: 1px solid var(--theme-border);
    }

    .date-row:last-child {
        border-bottom: none;
    }

    .date-label {
        color: var(--theme-text-primary);
    }

    .date-value {
        color: var(--theme-primary-dark);
        background: var(--theme-primary-light);
        border: 1px solid var(--theme-border);
        border-radius: 20px;
        padding: 4px 12px;
        white-space: nowrap;
    }

    /* Quick Actions */
    .quick-action-button {
        background: var(--theme-primary-light);
        border: 1px solid var(--theme-border);
        border-radius: 12px;
        color: var(--theme-text-primary);
        text-decoration: none !important;
        transition: all 0.3s ease;
    }

    .quick-action-button:hover {
        background: rgba(var(--theme-primary-rgb), 0.15);
        border-color: var(--theme-primary);
        transform: translateY(-3px);
        text-decoration: none !important;
    }

    .quick-action-icon {
        background: var(--theme-primary-light);
        border: 2px solid var(--theme-border);
        border-radius: 12px;
        flex-shrink: 0;
        transition: all 0.3s ease;
    }

    .quick-action-button:hover .quick-action-icon {
        background: rgba(var(--theme-primary-rgb), 0.2);
        transform: scale(1.05);
    }

    .quick-action-title {
        color: var(--theme-primary-dark);
    }

    .quick-action-text {
        color: var(--theme-text-secondary);
    }

    /* Modal */
    .modal-header {
        background: var(--theme-gradient);
        color: var(--theme-surface);
        border-bottom: 1px solid rgba(255, 255, 255, 0.15);
    }

    /* Alert Panel */
    .alert-panel {
        border-radius: 12px;
        border: none;
        box-shadow: 0 4px 12px var(--theme-shadow);
    }

    /* Default state: border only */
.grievance-btn {
  border: 2px solid #6a008a;
  color: #6a008a;
  background-color: transparent;
  transition: all 0.3s ease;
}

/* Hover state: filled background */
.grievance-btn:hover {
  background-color: #6a008a;
  color: #fff;
}   

    /* Responsive adjustments */
    @media (max-width: 576px) {
        .portal-title-text:after {
            width: 50px;
        }

        .portal-title-icon,
        .feature-icon,
        .quick-action-icon {
            width: 40px !important;
            height: 40px !important;
        }

        .portal-title-icon i,
        .feature-icon i,
        .quick-action-icon i {
            font-size: 1rem !important;
        }

        .feature-text {
            min-height: 2.5em;
            font-size: 0.875rem !important;
        }
    }

    @media (min-width: 576px) and (max-width: 768px) {
        .portal-title-icon,
        .feature-icon,
        .quick-action-icon {
            width: 44px !important;
            height: 44px !important;
        }

        .feature-text {
            min-height: 3em;
        }
    }

    @media (min-width: 768px) and (max-width: 992px) {
        .portal-title-icon,
        .feature-icon,
        .quick-action-icon {
            width: 48px !important;
            height: 48px !important;
        }

        .feature-text {
            min-height: 3em;
        }
    }

    @media (min-width: 992px) and (max-width: 1200px) {
        .portal-title-icon,
        .feature-icon,
        .quick-action-icon {
            width: 52px !important;
            height: 52px !important;
        }

        .feature-text {
            min-height: 2.5em;
        }
    }

    @media (min-width: 1200px) {
        .portal-title-icon,
        .feature-icon,
        .quick-action-icon {
            width: 56px !important;
            height: 56px !important;
        }

        .feature-text {
            min-height: 2.5em;
        }
    }
</style>

<div class="right-panel-container">
    <div class="container-fluid h-100 px-2 px-sm-3 px-md-4 py-2 py-sm-3 py-md-4">
        <!-- Portal Section -->
        <div class="row">
            <div class="col-12">
                <div class="portal-dark-section p-3 p-sm-4 p-lg-4 mb-3 mb-sm-4">
                    <!-- Portal Header with Background -->
                    <div class="portal-header-background">
                        <div class="d-flex align-items-center mb-3">
                            <div class="portal-title-icon d-flex align-items-center">
                                <i class="fas fa-user-circle" style="color: #ffffff; font-size: 2.5rem;"></i>
                            </div>
                            <div class="portal-title-text fw-bold fs-4 fs-sm-3 pb-2 pb-sm-3 flex-grow-1" style="color: #ffffff;">
                                UG-CET 2026 Candidate Portal
                            </div>
                        </div>
                        <p class="portal-subtitle fs-6 fs-sm-5 mb-4" style="color: rgba(255,255,255,0.9);">
                            Your comprehensive platform for all UG-CET 2026 processes.
                        </p>
                    </div>

                    <!-- Features Grid -->
                    <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-2 g-sm-3 g-md-4 mb-4">
                        <!-- Feature Items -->
                        <div class="col d-flex">
                            <div class="d-flex align-items-center p-2 p-sm-3 border-bottom border-white border-opacity-25 w-100 h-100">
                                <div class="feature-icon d-flex align-items-center justify-content-center me-3">
                                    <i class="fas fa-clipboard-check text-white fs-5"></i>
                                </div>
                                <span class="feature-text fs-6 fs-sm-5 lh-sm flex-grow-1" style="color: var(--dark-text);">
                                    Complete application tracking and status
                                </span>
                            </div>
                        </div>

                        <div class="col d-flex">
                            <div class="d-flex align-items-center p-2 p-sm-3 border-bottom border-white border-opacity-25 w-100 h-100">
                                <div class="feature-icon d-flex align-items-center justify-content-center me-3">
                                    <i class="fas fa-download text-white fs-5"></i>
                                </div>
                                <span class="feature-text fs-6 fs-sm-5 lh-sm flex-grow-1" style="color: var(--dark-text);">
                                    Download admit card & score card
                                </span>
                            </div>
                        </div>

                        <div class="col d-flex">
                            <div class="d-flex align-items-center p-2 p-sm-3 border-bottom border-white border-opacity-25 w-100 h-100">
                                <div class="feature-icon d-flex align-items-center justify-content-center me-3">
                                    <i class="fas fa-bell text-white fs-5"></i>
                                </div>
                                <span class="feature-text fs-6 fs-sm-5 lh-sm flex-grow-1" style="color: var(--dark-text);">
                                    Real-time notifications and updates
                                </span>
                            </div>
                        </div>

                        <div class="col d-flex">
                            <div class="d-flex align-items-center p-2 p-sm-3 border-bottom border-white border-opacity-25 w-100 h-100">
                                <div class="feature-icon d-flex align-items-center justify-content-center me-3">
                                    <i class="fas fa-handshake text-white fs-5"></i>
                                </div>
                                <span class="feature-text fs-6 fs-sm-5 lh-sm flex-grow-1" style="color: var(--dark-text);">
                                    Counseling and seat allotment
                                </span>
                            </div>
                        </div>

                        <div class="col d-flex">
                            <div class="d-flex align-items-center p-2 p-sm-3 border-bottom border-white border-opacity-25 w-100 h-100">
                                <div class="feature-icon d-flex align-items-center justify-content-center me-3">
                                    <i class="fas fa-shield-alt text-white fs-5"></i>
                                </div>
                                <span class="feature-text fs-6 fs-sm-5 lh-sm flex-grow-1" style="color: var(--dark-text);">
                                    Secure document upload portal
                                </span>
                            </div>
                        </div>

                        <div class="col d-flex">
                            <div class="d-flex align-items-center p-2 p-sm-3 border-bottom border-white border-opacity-25 w-100 h-100">
                                <div class="feature-icon d-flex align-items-center justify-content-center me-3">
                                    <i class="fas fa-headset text-white fs-5"></i>
                                </div>
                                <span class="feature-text fs-6 fs-sm-5 lh-sm flex-grow-1" style="color: var(--dark-text);">
                                    8:00 AM to 8:00PM helpdesk and support
                                </span>
                            </div>
                        </div>
                    </div>

                    <!-- Important Dates and Quick Actions -->
                    <div class="pt-3 pt-sm-4 mt-3 mt-sm-4 border-top border-white border-opacity-25">
                        <div class="row g-3 g-sm-4">
                            <!-- Important Dates -->
                            <div class="col-lg-6">
                                <div class="transparent-card h-100">
                                    <div class="card-body p-3 p-sm-4">
                                        <h3 class="card-title-main fw-bold fs-5 fs-sm-4 pb-2 mb-3">
                                            <i class="fas fa-calendar-alt me-2" style="color: var(--primary-color);"></i>
                                            CET 2026 Important Dates
                                        </h3>

                                        <!-- Date Rows 
                                        <div class="date-row py-2 d-flex justify-content-between align-items-center">
                                            <span class="date-label fs-6 fs-sm-5">Application Start Date</span>
                                            <span class="date-value fw-bold px-2 px-sm-3 py-1 ms-2 fs-6 fs-sm-5">17th Jan 2026</span>
                                        </div>
                                        <div class="date-row py-2 d-flex justify-content-between align-items-center">
                                            <span class="date-label fs-6 fs-sm-5">Last Date (Without Late Fee)</span>
                                            <span class="date-value fw-bold px-2 px-sm-3 py-1 ms-2 fs-6 fs-sm-5">17th FEB 2026</span>
                                        </div>
                                     -->
                                    </div>
                                </div>
                            </div>

                            <!-- Quick Actions -->
                            <div class="col-lg-6">
                                <div class="transparent-card h-100">
                                    <div class="card-body p-3 p-sm-4">
                                        <h3 class="card-title-main fw-bold fs-5 fs-sm-4 pb-2 mb-3">
                                            <i class="fas fa-cogs me-2" style="color: var(--primary-light);"></i>
                                            Quick Actions
                                        </h3>

                                        <div class="d-flex flex-column gap-2 gap-sm-3">
                                            <!-- Download Brochure Button -->
                                            <a href="javascript:void(0);" class="quick-action-button d-flex align-items-center p-2 p-sm-3"
                                                onclick="downloadBrochure()" tabindex="0" role="button" aria-label="Download CET 2026 Brochure PDF">
                                                <div class="quick-action-icon d-flex align-items-center justify-content-center me-2 me-sm-3">
                                                    <i class="fas fa-file-pdf text-white fs-5"></i>
                                                </div>
                                                <div class="quick-action-content">
                                                    <div class="quick-action-title fw-semibold fs-6 fs-sm-5 mb-1">Download Brochure</div>
                                                    <p class="quick-action-text mb-0 fs-6">Complete information booklet for CET 2026</p>
                                                </div>
                                            </a>

                                            <!-- Contact Us Button -->
                                            <a href="javascript:void(0);" class="quick-action-button d-flex align-items-center p-2 p-sm-3"
                                                data-bs-toggle="modal" data-bs-target="#contactModal" tabindex="0" role="button"
                                                aria-label="Contact KEA - Open contact information modal">
                                                <div class="quick-action-icon d-flex align-items-center justify-content-center me-2 me-sm-3">
                                                    <i class="fas fa-headset text-white fs-5"></i>
                                                </div>
                                                <div class="quick-action-content">
                                                    <div class="quick-action-title fw-semibold fs-6 fs-sm-5 mb-1">Contact Us</div>
                                                    <p class="quick-action-text mb-0 fs-6">Get help and support from KEA</p>
                                                </div>
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Hidden ASP.NET Controls -->
        <input type="submit" name="RightPanelControl$btnDownloadBrochure" value="Download" id="RightPanelControl_btnDownloadBrochure" class="d-none" />
        
    </div>
</div>

<!-- Contact Modal -->
<div class="modal fade" id="contactModal" tabindex="-1" aria-labelledby="contactModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4">
            <div class="modal-header">
                <h5 class="modal-title fs-5" id="contactModalLabel">
                    <i class="fas fa-headset me-2"></i>Contact Karnataka Examination Authority
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <!-- Modal content -->
                <div class="mb-3 pb-3 border-bottom" style="border-color: rgba(175, 18, 176, 0.2) !important;">
                    <h6 class="fw-bold fs-6 mb-2"><i class="fas fa-map-marker-alt me-2" style="color: var(--primary-dark);"></i>Office Address</h6>
                    <p class="mb-2">KEA, 18th Cross, Sampige Road, Malleshwaram, Bangalore - 560012</p>
                    <a href="https://www.google.com/maps/search/KEA+Bangalore" target="_blank"
                        class="btn btn-outline-primary btn-sm">
                        <i class="fas fa-external-link-alt me-1"></i>Open in Maps
                    </a>
                </div>

                <div class="mb-3 pb-3 border-bottom" style="border-color: rgba(175, 18, 176, 0.2) !important;">
                    <h6 class="fw-bold fs-6 mb-2"><i class="fas fa-phone me-2" style="color: var(--primary-dark);"></i>Call Centre</h6>
                    <p class="mb-2">Available Full Day, 08:00  to 17:30 </p>
                    <a href="tel:+91**********" class="btn btn-outline-success btn-sm d-block mb-2">
                        <i class="fas fa-phone me-1"></i>080 - 23460460
                    </a>
                </div>

                <div class="mb-3 pb-3 border-bottom" style="border-color: rgba(175, 18, 176, 0.2) !important;">
                    <h6 class="fw-bold fs-6 mb-2">
                        <i class="fas fa-exclamation-circle me-2" style="color: var(--primary-dark);"></i>Grievance Support
                    </h6>
                    <p class="mb-2">Submit your grievance online</p>
                    <a href="https://cetonline.karnataka.gov.in/keaenquiry/forms/enquiry.aspx"
                        class="btn btn-sm d-block mb-2 grievance-btn"
                        target="_blank"
                        rel="noopener noreferrer">
                        <i class="fas fa-file-alt me-1"></i>Grievance Form
                    </a>
                </div>

                <div class="mb-3 pb-3 border-bottom" style="border-color: rgba(175, 18, 176, 0.2) !important;">
                    <h6 class="fw-bold fs-6 mb-2"><i class="fas fa-envelope me-2" style="color: var(--primary-dark);"></i>Email Support</h6>
                    <p class="mb-2">Send your queries and documents</p>
                    <a href="mailto:keauthority-ka@nic.in" class="btn btn-outline-warning btn-sm d-block mb-2">
                        <i class="fas fa-envelope me-1"></i>keauthority-ka@nic.in
                    </a>
                </div>

                <div>
                    <h6 class="fw-bold fs-6 mb-2"><i class="fas fa-share-alt me-2" style="color: var(--primary-dark);"></i>Social Media</h6>
                    <div class="d-flex flex-wrap gap-2">
                        <a href="https://x.com/KEA_karnataka" target="_blank"
                            class="btn btn-outline-info btn-sm flex-grow-1">
                            <i class="fab fa-twitter me-1"></i>Twitter
                        </a>
                        <a href="www.youtube.com/@keavikasana5543" target="_blank"
                            class="btn btn-outline-danger btn-sm flex-grow-1">
                            <i class="fab fa-youtube me-1"></i>YouTube
                        </a>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Close</button>
            </div>
        </div>
    </div>
</div>

<!-- JavaScript -->
<script type="text/javascript">
    function downloadBrochure() {
        try {
            const downloadBtn = document.querySelector('[onclick="downloadBrochure()"]');
            if (!downloadBtn) return;

            const originalHtml = downloadBtn.innerHTML;
            downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Downloading...';
            downloadBtn.disabled = true;

            setTimeout(() => {
                downloadBtn.innerHTML = originalHtml;
                downloadBtn.disabled = false;

                const dummyPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
                const link = document.createElement('a');
                link.href = dummyPdfUrl;
                link.download = 'CET2026_Brochure.pdf';
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                showToast('Brochure download started! Check your downloads folder.', 'success');
            }, 500);
        } catch (error) {
            console.error('Download error:', error);
            showToast('Download failed. Please try again.', 'error');

            const downloadBtn = document.querySelector('[onclick="downloadBrochure()"]');
            if (downloadBtn) {
                downloadBtn.innerHTML = originalHtml;
                downloadBtn.disabled = false;
            }
        }
    }

    function showToast(message, type) {
        const toast = document.createElement('div');
        toast.className = `alert alert-${type === 'success' ? 'success' : 'danger'} position-fixed`;
        toast.style.cssText = 'top: 20px; right: 20px; z-index: 1055; min-width: 250px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);';
        toast.innerHTML = `<div class="d-flex align-items-center"><i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i><span>${message}</span></div>`;
        document.body.appendChild(toast);

        setTimeout(() => {
            if (toast && toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 3000);
    }

    document.addEventListener('DOMContentLoaded', function () {
        // Handle keyboard navigation
        document.querySelectorAll('.quick-action-button').forEach(button => {
            button.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    button.click();
                }
            });
        });

        // Handle offline/online status
        window.addEventListener('online', () => {
            showToast('You are back online!', 'success');
        });

        window.addEventListener('offline', () => {
            showToast('You are offline. Some features may not work.', 'warning');
        });
    });
</script>
                            </div>
                        </div>
                    

<script type="text/javascript">
//<![CDATA[
Sys.Application.add_init(function() {
    $create(AjaxControlToolkit.ModalPopupBehavior, {"BackgroundCssClass":"modalBackgroundarun","CancelControlID":"confirmpopup_btnclose","PopupControlID":"confirmpopup_pnlPopup","dynamicServicePath":"/onlineapp2026/forms/login.aspx","id":"confirmpopup_mpe"}, null, null, $get("confirmpopup_lnkbtn_DummyLnkBtn"));
});
Sys.Application.add_init(function() {
    $create(AjaxControlToolkit.ModalPopupBehavior, {"BackgroundCssClass":"modalBackgroundarun","CancelControlID":"ModalPopUp_btnclose","PopupControlID":"ModalPopUp_pnlPopup","dynamicServicePath":"/onlineapp2026/forms/login.aspx","id":"ModalPopUp_mpe"}, null, null, $get("ModalPopUp_lnkbtn_DummyLnkBtn"));
});
//]]>
</script>
</form>
                </div>
            </div>
        </div>
    
        </div>
    <!-- Footer -->
   

    <!-- Footer User Control -->


<footer class="site-footer fixed-bottom theme-gradient-bg">
    <div class="container-fluid">
        <div class="row">
            <div class="col-12 text-center py-3">
                <p class="mb-2">
                    © 2026 Karnataka Examinations Authority. All rights reserved.
                </p>
                <p class="mb-0 small opacity-90">
                    <i class="bi bi-incognito"></i> | Developed and managed by the KEA Team.
                </p>
            </div>
        </div>
    </div>
</footer>
    <div style="padding-bottom: 120px;"></div>

    <!-- Scripts -->
    <script src="../../vendors/base/vendor.bundle.base.js"></script>
    <script type="text/javascript" src="../assets/js/jquery/jquery-3.6.3.min.js"></script>
    <script type="text/javascript" src="../assets/js/jquery-ui/jquery-ui.min.js"></script>
    <script src="../assets/js/otp.js"></script>
    
    <script src="../assets/bootstrap/js/bootstrap.bundle.min.js"></script>
    <script src="../assets/bootstrap/js/theme.js"></script>
              <script type="text/javascript">
                  var otpInterval;

                  function startTimer(duration) {
                      var timer = duration, display = document.getElementById('otpTimer');
                      var container = document.getElementById('timerContainer');
                      var resendBtn = document.getElementById('btnResendOTP');

                   // Clear existing interval if any
                   if (otpInterval) clearInterval(otpInterval);

                   otpInterval = setInterval(function () {
                       if (display) {
                           display.innerText = timer;
                       }

                       if (--timer < 0) {
                           clearInterval(otpInterval);
                           if (container) container.style.display = 'none';
                           if (resendBtn) resendBtn.classList.remove('d-none');
                       }
                   }, 1000);
               }

               // 1. Start ticking on initial page load
               document.addEventListener("DOMContentLoaded", function () {
                   startTimer(60);
               });

               // 2. Start ticking after ASP.NET AJAX Postbacks (UpdatePanel)
               if (typeof Sys !== 'undefined' && Sys.WebForms && Sys.WebForms.PageRequestManager) {
                   var prm = Sys.WebForms.PageRequestManager.getInstance();
                   prm.add_endRequest(function () {
                       // Re-check if the timer element exists after postback
                       if (document.getElementById('otpTimer')) {
                           startTimer(60);
                       }
                   });
               }
</script>
</body>
</html>
