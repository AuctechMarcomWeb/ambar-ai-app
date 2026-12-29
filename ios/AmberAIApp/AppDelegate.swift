import UIKit
import FirebaseCore

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Firebase (push notifications). Needs ios/AmberAIApp/GoogleService-Info.plist;
    // without it the app still runs, only push stays off.
    if FirebaseApp.app() == nil,
       Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil {
      FirebaseApp.configure()
    } else if FirebaseApp.app() == nil {
      print("[Firebase] GoogleService-Info.plist missing — iOS push disabled")
    }
    return true
  }
}
