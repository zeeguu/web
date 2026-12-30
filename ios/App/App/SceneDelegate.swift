import UIKit
import Capacitor

/// Creates the window, keeps shares for the web app, and passes all other links
/// on to Capacitor's SceneDelegateProxy.
///
/// The proxy's own scene(_:willConnectTo:) is deliberately not called: it would
/// announce shares as links too, and useDeepLinkHandler.js would try to open them.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let window = UIWindow(windowScene: windowScene)
        let bridgeViewController = CAPBridgeViewController()
        window.rootViewController = bridgeViewController
        self.window = window
        window.makeKeyAndVisible()
        NotificationCenter.default.post(name: .capacitorSceneWillConnect, object: scene)

        // On a cold start the link arrives here, not in the methods below. Loading
        // the view registers the plugins, so they are there to hear about it.
        bridgeViewController.loadViewIfNeeded()
        connectionOptions.urlContexts.forEach { open($0, in: scene) }
        connectionOptions.userActivities.forEach { SceneDelegateProxy.shared.scene(scene, continue: $0) }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        URLContexts.forEach { open($0, in: scene) }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }

    // Where a share waits for the web app: Capacitor Preferences' own storage
    // (UserDefaults, keys prefixed "CapacitorStorage."), read by
    // src/hooks/usePendingShare.js. Keep the key and event name in step with
    // src/texts/pendingShare.js.
    private let pendingShareKey = "CapacitorStorage.zeeguu.pendingShare"
    private let shareWaitingEvent = "zeeguu:share"

    private func open(_ context: UIOpenURLContext, in scene: UIScene) {
        let url = context.url
        // From the Share Extension: org.zeeguu.app://shared-text?text=<text>
        // or org.zeeguu.app://shared-article?url=<link>
        if url.scheme == "org.zeeguu.app", url.host == "shared-text" || url.host == "shared-article" {
            let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
            var share: [String: String] = [:]
            for name in ["text", "url"] {
                if let value = items.first(where: { $0.name == name })?.value, !value.isEmpty {
                    share[name] = value
                }
            }
            if !share.isEmpty {
                storePendingShare(share)
            }
            return
        }

        SceneDelegateProxy.shared.scene(scene, openURLContexts: [context])
    }

    /// Stores the share for the web app to take when it is ready, and nudges a
    /// page that is already running. If it isn't yet, nothing is lost: the web
    /// app looks for a waiting share when it starts and when it resumes.
    private func storePendingShare(_ share: [String: String]) {
        guard let data = try? JSONSerialization.data(withJSONObject: share),
              let json = String(data: data, encoding: .utf8) else { return }
        UserDefaults.standard.set(json, forKey: pendingShareKey)

        if let vc = window?.rootViewController as? CAPBridgeViewController,
           let webView = vc.bridge?.webView {
            webView.evaluateJavaScript("window.dispatchEvent(new Event('\(shareWaitingEvent)'))", completionHandler: nil)
        }
    }

}
