import AVFoundation
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // 무음 모드에서도 발음이 들리게 한다
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        return true
    }

    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: nil, sessionRole: session.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = WebViewController()
        window.makeKeyAndVisible()
        self.window = window
    }
}

final class WebViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private var webView: WKWebView!
    private let files = BundleFiles()
    private let savedKey = "webStorage"

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(files, forURLScheme: BundleFiles.scheme)
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsInlineMediaPlayback = true
        config.userContentController.addUserScript(
            WKUserScript(source: storageScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(self, name: "save")

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        openApp()
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    private func openApp() {
        webView.load(URLRequest(url: URL(string: "\(BundleFiles.scheme)://app/index.html")!))
    }

    // 즐겨찾기와 설정을 앱 저장소(UserDefaults)에도 남겨, 웹 저장소가 비워져도 되살린다
    private func storageScript() -> String {
        let saved = UserDefaults.standard.dictionary(forKey: savedKey) as? [String: String] ?? [:]
        let data = (try? JSONSerialization.data(withJSONObject: saved)) ?? Data("{}".utf8)
        let json = String(decoding: data, as: UTF8.self)
        return """
        (() => {
          const saved = \(json);
          for (const k in saved) if (localStorage.getItem(k) === null) localStorage.setItem(k, saved[k]);
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) {
            set.call(this, k, v);
            window.webkit.messageHandlers.save.postMessage([String(k), String(v)]);
          };
        })();
        """
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let pair = message.body as? [String], pair.count == 2 else { return }
        var saved = UserDefaults.standard.dictionary(forKey: savedKey) as? [String: String] ?? [:]
        saved[pair[0]] = pair[1]
        UserDefaults.standard.set(saved, forKey: savedKey)
    }

    // 자료 출처 같은 바깥 링크는 사파리에서 연다
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, url.scheme == "https" || url.scheme == "http" {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
        } else {
            decisionHandler(.allow)
        }
    }

    // 메모리가 부족해 웹 화면이 닫히면 다시 연다
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        openApp()
    }
}

/// 앱 안의 docs 폴더를 vocab://app/... 주소로 내준다
final class BundleFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "vocab"
    private let root = Bundle.main.resourceURL!.appendingPathComponent("docs", isDirectory: true)
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8",
                         "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8",
                         "mp3": "audio/mpeg", "woff2": "font/woff2"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path)
        let data = try? Data(contentsOf: file)
        let headers = ["Content-Type": types[file.pathExtension] ?? "application/octet-stream",
                       "Content-Length": String(data?.count ?? 0)]
        let response = HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200,
                                       httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(response)
        task.didReceive(data ?? Data())
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
