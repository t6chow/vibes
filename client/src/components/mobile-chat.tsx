import { useState } from "react";
import ChatContainer from "./chat-container";

interface MobileChatProps {
  playbookId?: string;
  playbookTitle?: string;
}

export default function MobileChat({ playbookId, playbookTitle }: MobileChatProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Mobile Chat Widget (Hidden on Desktop) */}
      <div className="fixed bottom-6 right-6 lg:hidden z-50">
        <button
          onClick={() => setIsOpen(true)}
          className="bg-primary-500 text-white w-14 h-14 rounded-full shadow-lg hover:bg-primary-600 transition-colors flex items-center justify-center"
        >
          <i className="fas fa-comments text-xl"></i>
        </button>
      </div>

      {/* Mobile Chat Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 lg:hidden">
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-xl max-h-[80vh] flex flex-col">
            <div className="border-b border-neutral-100 p-4 flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-success-500 rounded-full flex items-center justify-center mr-3">
                  <i className="fas fa-robot text-white text-sm"></i>
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-800">AI Assistant</h3>
                  {playbookTitle && (
                    <p className="text-xs text-neutral-500">{playbookTitle}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-neutral-400 hover:text-neutral-600"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ChatContainer playbookId={playbookId} playbookTitle={playbookTitle} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
