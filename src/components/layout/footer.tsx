import Link from "next/link";
import { SubscribeBox } from "@/components/subscribe/subscribe-box";
import { FooterAccountLink } from "@/components/account/footer-account-links";

export function Footer() {
  return (
    <footer id="subscribe" className="estabizz-footer">
      <div className="estabizz-container">
        <SubscribeBox variant="footer" source="footer" />

        <div className="footer-top-grid">
          {/* Brand Intro Column */}
          <div className="footer-intro space-y-3">
            {/* Navy lettering needs a light ground to read on the dark footer. */}
            <Link href="/" aria-label="CityAuction home" className="footer-logo-link">
              <img src="/cityauction-logo.png" alt="CityAuction" width={900} height={213} className="h-11 sm:h-12 w-auto object-contain" />
            </Link>

            <p className="text-xs text-[#aab3ba] leading-relaxed max-w-sm pt-2">
              CityAuction is an auction and asset opportunity ecosystem connecting buyers,
              investors, institutional sellers, developers and strategic capital.
            </p>

            <p className="text-xs text-[#d5bd95] font-semibold">
              A venture of Estabizz Fintech Private Limited
            </p>

            <div className="footer-contact-box text-xs space-y-1">
              <strong className="text-white block font-semibold">Contact CityAuction</strong>
              <div className="text-[#aab3ba]">
                <a href="tel:+919825669668" className="hover:text-white transition-colors">
                  +91 98256 69668
                </a>
              </div>
              <div className="text-[#aab3ba]">
                <a href="mailto:info@estabizz.com" className="hover:text-white transition-colors">
                  info@estabizz.com
                </a>
              </div>
              <span className="text-[11px] text-gray-400 block pt-1 leading-normal">
                Gyan Marg, PDPU Road, Raysan, Gandhinagar, Gujarat – India
              </span>
            </div>
          </div>

          {/* Col 1: Explore Auctions */}
          <div>
            <h4>Explore Auctions</h4>
            <Link href="/auctions">All Opportunities</Link>
            <Link href="/locations">Auctions by State &amp; City</Link>
            <Link href="/auctions?auctionType=SARFAESI">SARFAESI Auctions</Link>
            <Link href="/auctions?auctionType=DRT">DRT Auctions</Link>
            <Link href="/auctions?auctionType=NPA">NPA Auctions</Link>
            <Link href="/auctions?auctionType=FORWARD">Forward Auctions</Link>
          </div>

          {/* Col 2: Buyer Services */}
          <div>
            <h4>Buyer Services</h4>
            <Link href="/how-it-works">How It Works</Link>
            <Link href="/auction-alerts">Personalised Alerts</Link>
            <Link href="/investor-desk">Investor Desk &amp; Diligence</Link>
            <FooterAccountLink />
            <Link href="/auctions">Browse Auctions</Link>
          </div>

          {/* Col 3: Institutional */}
          <div>
            <h4>Institutional</h4>
            <Link href="/liquidate-an-asset">Liquidate an Asset</Link>
            <Link href="/institutional-services">Institutional Services</Link>
            <Link href="/institution/login">Bank &amp; institution login</Link>
            <Link href="/institution/register">Register your institution</Link>
            <FooterAccountLink institutional />
            <Link href="/liquidate-an-asset#dataroom">Buyer Data Room</Link>
          </div>

          {/* Col 4: Special Opportunities */}
          <div>
            <h4>Special Opportunities</h4>
            <Link href="/customs-auction">Customs Auctions</Link>
            <Link href="/next-chapter">Next Chapter</Link>
            <Link href="/next-chapter#companies">Companies / Business Sale</Link>
            <Link href="/next-chapter#developers">Projects / JV Opportunities</Link>
            <Link href="/auctions?category=OTHER">Going Concern Opportunities</Link>
          </div>

          {/* Col 5: Company */}
          <div>
            <h4>Company</h4>
            <Link href="/about">About CityAuction</Link>
            <Link href="/how-it-works">How CityAuction Works</Link>
            <Link href="/careers">Careers</Link>
            <Link href="/contact">Contact Us</Link>
            <Link href="/feedback">Feedback</Link>
            <Link href="/resources/faqs">FAQs</Link>
            <Link href="/resources">Insights & Resources</Link>
          </div>
        </div>

        {/* Regulatory Platform Disclosure */}
        <div className="disclosure-box">
          <strong className="text-[#c9d2d7] block mb-1">Platform Disclosure:</strong>
          CityAuction operates as an auction-information, marketplace, buyer-discovery and
          transaction-support platform. Unless expressly stated for a particular transaction,
          CityAuction is not the owner, lender, secured creditor, Liquidator, Recovery Officer,
          Customs authority, auctioning authority or e-auction service provider in respect of a
          listed asset. Auctions and statutory sale processes are conducted by the competent
          institution, authorised stakeholder or appointed auction platform, as applicable. Users
          should independently review the relevant notice, title, encumbrances, possession status,
          dues, litigation, physical condition, eligibility, compliance requirements and other
          material matters before participating. Professional legal, valuation, financing or other
          specialised services, where offered, remain subject to engagement with appropriately
          eligible professionals or institutions and their applicable terms.
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom-row">
          <div>
            © 2026 CityAuction. A venture of Estabizz Fintech Private Limited. All rights
            reserved.
          </div>
          <div className="flex items-center gap-2 flex-wrap text-xs text-[#aab3ba]">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms & Conditions
            </Link>
            <span>·</span>
            <Link href="/disclaimer" className="hover:text-white transition-colors">
              Disclaimer
            </Link>
            <span>·</span>
            <Link href="/risk-disclosure" className="hover:text-white transition-colors">
              Risk Disclosure
            </Link>
            <span>·</span>
            <Link
              href="/verified-information-policy"
              className="hover:text-white transition-colors"
            >
              Verified Information Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
