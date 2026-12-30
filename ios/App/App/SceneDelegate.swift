import UIKit
import Capacitor

/// Capacitor 7 has no scene support of its own (that came in 8.5), so this
/// creates the window and passes links on to Capacitor's app-delegate proxy.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let window = UIWindow(windowScene: windowScene)
        window.rootViewController = CAPBridgeViewController()
        self.window = window
        window.makeKeyAndVisible()

        // On a cold start the link arrives here, not in the methods below.
        // The bridge is loaded by now, so its plugins hear about it.
        connectionOptions.urlContexts.forEach(open)
        connectionOptions.userActivities.forEach(continueActivity)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        URLContexts.forEach(open)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        continueActivity(userActivity)
    }

    // Where a share waits for the web app: Capacitor Preferences' own storage
    // (UserDefaults, keys prefixed "CapacitorStorage."), read by
    // src/hooks/usePendingShare.js. Keep the key and event name in step with
    // src/texts/pendingShare.js.
    private let pendingShareKey = "CapacitorStorage.zeeguu.pendingShare"
    private let shareWaitingEvent = "zeeguu:share"

    private func open(_ context: UIOpenURLContext) {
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

        var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
        if let source = context.options.sourceApplication {
            options[.sourceApplication] = source
        }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: options)
    }

    private func continueActivity(_ userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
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
